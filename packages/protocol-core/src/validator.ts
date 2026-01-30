import Ajv from 'ajv';
import addFormats from 'ajv-formats';
import {
  entityRegistrationSchema,
  protocolMessageSchema,
  smsServiceSchema,
  ivrServiceSchema,
  tokenTransferServiceSchema
} from './schemas.js';

/**
 * Protocol validator using AJV
 */
export class ProtocolValidator {
  private ajv: Ajv;

  constructor() {
    this.ajv = new Ajv({ allErrors: true });
    addFormats(this.ajv);
    
    // Add schemas
    this.ajv.addSchema(entityRegistrationSchema);
    this.ajv.addSchema(protocolMessageSchema);
    this.ajv.addSchema(smsServiceSchema);
    this.ajv.addSchema(ivrServiceSchema);
    this.ajv.addSchema(tokenTransferServiceSchema);
  }

  /**
   * Validate entity registration
   */
  validateRegistration(data: any): { valid: boolean; errors?: string[] } {
    const validate = this.ajv.getSchema('entity-registration');
    if (!validate) {
      return { valid: false, errors: ['Schema not found'] };
    }

    const valid = validate(data);
    if (!valid) {
      return {
        valid: false,
        errors: validate.errors?.map(e => `${e.instancePath} ${e.message}`) || []
      };
    }

    return { valid: true };
  }

  /**
   * Validate protocol message
   */
  validateMessage(data: any): { valid: boolean; errors?: string[] } {
    const validate = this.ajv.getSchema('protocol-message');
    if (!validate) {
      return { valid: false, errors: ['Schema not found'] };
    }

    const valid = validate(data);
    if (!valid) {
      return {
        valid: false,
        errors: validate.errors?.map(e => `${e.instancePath} ${e.message}`) || []
      };
    }

    return { valid: true };
  }

  /**
   * Validate message content against service schema
   */
  validateContent(content: any, schema: any): { valid: boolean; errors?: string[] } {
    try {
      const validate = this.ajv.compile(schema);
      const valid = validate(content);
      
      if (!valid) {
        return {
          valid: false,
          errors: validate.errors?.map(e => `${e.instancePath} ${e.message}`) || []
        };
      }

      return { valid: true };
    } catch (error) {
      return {
        valid: false,
        errors: [error instanceof Error ? error.message : 'Validation error']
      };
    }
  }

  /**
   * Get service schema by type
   */
  getServiceSchema(serviceType: string): any {
    const schemaMap: Record<string, any> = {
      sms: smsServiceSchema,
      ivr: ivrServiceSchema,
      token_transfer: tokenTransferServiceSchema
    };

    return schemaMap[serviceType];
  }
}

// Export singleton instance
export const validator = new ProtocolValidator();
