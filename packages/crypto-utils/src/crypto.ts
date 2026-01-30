import { PrivateKey } from "eciesjs";
import secp256k1 from "secp256k1";
import { encrypt as eciesEncrypt, decrypt as eciesDecrypt } from "eciesjs";
import * as crypto from "crypto";
import CryptoJS from "crypto-js";
import sha3 from "js-sha3";

const secp = secp256k1;
const ecies = { encrypt: eciesEncrypt, decrypt: eciesDecrypt };

export function generateKeyPair() {
  const privateKey = new PrivateKey();
  const publicKey = privateKey.publicKey;

  return {
    privateKey: "0x" + privateKey.toHex(),
    publicKey: "0x" + publicKey.toHex()
  };
}

export function getPublicKeyFromPrivateKey(privateKey: string): string {
  const priv = Buffer.from(privateKey.replace("0x", ""), "hex");
  const publicKey = secp.publicKeyCreate(priv, true); // compressed
  return "0x" + Buffer.from(publicKey).toString("hex");
}

/**
 * Create an Ethereum address from a public key
 * @param publicKey 33-byte compressed or 65-byte uncompressed public key with 0x prefix
 * @returns Ethereum address (checksum format) with 0x prefix
 */
export function createEthereumAddress(publicKey: string): string {
  let pubKeyBuffer = Buffer.from(publicKey.replace("0x", ""), "hex");
  
  // If compressed (33 bytes), convert to uncompressed (65 bytes)
  if (pubKeyBuffer.length === 33) {
    pubKeyBuffer = Buffer.from(secp.publicKeyConvert(pubKeyBuffer, false));
  }
  
  // Remove the 0x04 prefix from uncompressed key (first byte)
  const pubKeyWithoutPrefix = pubKeyBuffer.slice(1);
  
  // Hash the public key using keccak256
  const hash = sha3.keccak256(pubKeyWithoutPrefix);
  
  // Take the last 20 bytes (40 hex chars) as the address
  const address = "0x" + hash.slice(-40);
  
  // Return checksum address
  return getChecksumAddress(address);
}

/**
 * Convert an address to checksum format
 * @param address Ethereum address (case-insensitive)
 * @returns Checksum formatted Ethereum address
 */
function getChecksumAddress(address: string): string {
  address = address.toLowerCase().replace("0x", "");
  const hash = sha3.keccak256(address);
  let checksumAddress = "0x";
  
  for (let i = 0; i < address.length; i++) {
    if (parseInt(hash[i], 16) >= 8) {
      checksumAddress += address[i].toUpperCase();
    } else {
      checksumAddress += address[i];
    }
  }
  
  return checksumAddress;
}

/**
 * Encrypt data using an Ethereum address
 * The address is used to derive the public key for encryption
 * @param ethereumAddress Ethereum address with 0x prefix
 * @param privateKey The private key corresponding to the address (needed to derive public key)
 * @param data String data to encrypt
 * @returns Encrypted data as hex string with 0x prefix
 */
export function encryptWithEthereumAddress(ethereumAddress: string, privateKey: string, data: string): string {
  // Derive public key from private key
  const publicKey = getPublicKeyFromPrivateKey(privateKey);
  
  // Verify that the private key corresponds to the given Ethereum address
  const derivedAddress = createEthereumAddress(publicKey);
  if (derivedAddress.toLowerCase() !== ethereumAddress.toLowerCase()) {
    throw new Error("Private key does not correspond to the given Ethereum address");
  }
  
  // Encrypt using the public key
  return encryptWithPublicKey(publicKey, data);
}

/**
 * Decrypt data using a private key (corresponding to an Ethereum address)
 * @param privateKey 32-byte hex private key with 0x prefix
 * @param encryptedData Hex string returned from encryptWithEthereumAddress
 * @returns Decrypted data string
 */
export function decryptWithEthereumPrivateKey(privateKey: string, encryptedData: string): string {
  return decryptWithPrivateKey(privateKey, encryptedData);
}

/**
 * Sign data using ECDSA with secp256k1
 * @param privateKey 32-byte hex private key with 0x prefix
 * @param data string to sign
 * @returns signature as hex string with 0x prefix (r + s + v)
 */
export function signData(privateKey: string, data: string): string {
  const priv = Buffer.from(privateKey.replace("0x", ""), "hex");
  const msgHash = crypto.createHash("sha256").update(Buffer.from(data, "utf8")).digest();
  // @ts-ignore
  const { signature, recid } = secp.ecdsaSign(msgHash, priv);
  const r = Buffer.from(signature.slice(0, 32)).toString("hex");
  const s = Buffer.from(signature.slice(32, 64)).toString("hex");
  const v = recid.toString(16);
  return "0x" + r + s + v;
}

/**
 * Recover public key from signed data using ECDSA
 * @param data string that was signed
 * @param signature hex string with 0x prefix (r + s + v)
 * @returns recovered public key in hex format with 0x prefix
 */
export function recoverPublicKey(data: string, signature: string): string {
  const sigHex = signature.slice(2); // remove 0x
  const r = "0x" + sigHex.slice(0, 64);
  const s = "0x" + sigHex.slice(64, 128);
  const v = parseInt(sigHex.slice(128), 16);
  const msgHash = crypto.createHash("sha256").update(Buffer.from(data, "utf8")).digest();
  const sigBuffer = Buffer.concat([
    Buffer.from(r.replace("0x", ""), "hex"),
    Buffer.from(s.replace("0x", ""), "hex")
  ]);
  // @ts-ignore
  const publicKey = secp.ecdsaRecover(sigBuffer, v, msgHash, true); // compressed
  return "0x" + Buffer.from(publicKey).toString("hex");
}

export function encryptWithPublicKey(publicKey: string, data: string): string {
  const pub = Buffer.from(publicKey.replace("0x", ""), "hex");
  const encrypted = ecies.encrypt(pub, Buffer.from(data, "utf8"));
  return "0x" + encrypted.toString("hex");
}

/**
 * Decrypt encrypted payload using the private key
 * @param privateKey 32-byte hex private key
 * @param encryptedData hex string returned from encryptWithPublicKey
 * @returns decrypted data string
 */
export function decryptWithPrivateKey(privateKey: string, encryptedData: string): string {
  const priv = Buffer.from(privateKey.replace("0x", ""), "hex");
  const encrypted = Buffer.from(encryptedData.replace("0x", ""), "hex");

  const decrypted = ecies.decrypt(priv, encrypted);
  return decrypted.toString("utf8");
}

export function encryptLargeData(publicKey: string, data: ArrayBuffer) {
  // Step 1: generate random AES key
  const aesKey = CryptoJS.lib.WordArray.random(32).toString(CryptoJS.enc.Hex);

  // Step 2: AES encrypt file
  const wordArray = CryptoJS.lib.WordArray.create(new Uint8Array(data));
  const iv = CryptoJS.lib.WordArray.random(16);
  const encryptedFile = CryptoJS.AES.encrypt(wordArray, aesKey, { iv }).toString();

  // Step 3: Encrypt AES key using ECIES
  const encryptedAesKey = ecies
    .encrypt(Buffer.from(publicKey.slice(2), "hex"), Buffer.from(aesKey, "utf8"))
    .toString("hex");

  return {
    encryptedFile,
    encryptedAesKey,
    iv: iv.toString(CryptoJS.enc.Hex)
  };
}

export function decryptLargeData(privateKey: string, payload: any) {
  const { encryptedFile, encryptedAesKey, iv } = payload;

  // Step 1: decrypt AES key using private key
  const aesKey = ecies
    .decrypt(
      Buffer.from(privateKey.slice(2), "hex"),
      Buffer.from(encryptedAesKey, "hex")
    )
    .toString();

  // Step 2: AES decrypt file
  const decrypted = CryptoJS.AES.decrypt(encryptedFile, aesKey, {
    iv: CryptoJS.enc.Hex.parse(iv)
  });

  const bytes = CryptoJS.enc.Hex.stringify(decrypted);
  const array = Uint8Array.from(Buffer.from(bytes, "hex"));

  return array.buffer;
}
