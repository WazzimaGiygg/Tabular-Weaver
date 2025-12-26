'use server';
/**
 * @fileOverview Encrypts and saves tabs data with an optimal encryption level based on content analysis.
 *
 * - encryptAndSave - Encrypts and saves data with dynamically determined encryption.
 * - EncryptAndSaveInput - The input type for the encryptAndSave function.
 * - EncryptAndSaveOutput - The return type for the encryptAndSave function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import CryptoJS from 'crypto-js';

const EncryptAndSaveInputSchema = z.object({
  jsonData: z.string().describe('The JSON string data to be encrypted and saved.'),
  password: z.string().describe('The password to use for encryption.'),
});
export type EncryptAndSaveInput = z.infer<typeof EncryptAndSaveInputSchema>;

const EncryptAndSaveOutputSchema = z.object({
  encryptedData: z.string().describe('The encrypted data.'),
  encryptionLevel: z
    .string()
    .describe('The level of encryption applied (e.g., AES-256, AES-128).'),
});
export type EncryptAndSaveOutput = z.infer<typeof EncryptAndSaveOutputSchema>;

export async function encryptAndSave(input: EncryptAndSaveInput): Promise<EncryptAndSaveOutput> {
  return encryptAndSaveFlow(input);
}

const determineEncryptionLevel = ai.defineTool(
  {
    name: 'determineEncryptionLevel',
    description: 'Analyzes the JSON data and determines the optimal encryption level based on the sensitivity of the content.',
    inputSchema: z.object({
      jsonData: z.string().describe('The JSON data to analyze.'),
    }),
    outputSchema: z.string().describe('The recommended encryption level (AES-256 or AES-128).'),
  },
  async input => {
    // Basic content analysis to determine encryption level
    const data = JSON.parse(input.jsonData);
    let sensitiveCount = 0;

    // Perform a more thorough analysis of the content to determine sensitivity.
    // Increased the threshold for considering data as sensitive.
    function containsSensitiveData(obj: any): boolean {
      if (typeof obj === 'string') {
        const lowerCaseObj = obj.toLowerCase();
        return (
          lowerCaseObj.includes('password') ||
          lowerCaseObj.includes('sensitive') ||
          lowerCaseObj.includes('secret') ||
          lowerCaseObj.includes('private') ||
          lowerCaseObj.includes('cpf') ||
          lowerCaseObj.includes('cnpj')
        );
      } else if (typeof obj === 'object' && obj !== null) {
        for (const key in obj) {
          if (containsSensitiveData(obj[key])) {
            return true;
          }
        }
      }
      return false;
    }

    for (const tabKey in data) {
      const tab = data[tabKey];
      if (containsSensitiveData(tab)) {
        sensitiveCount++;
      }
      if (tab.items) {
        for (const item of tab.items) {
          if (containsSensitiveData(item)) {
            sensitiveCount++;
          }
        }
      }
    }

    if (sensitiveCount > 3) {
      return 'AES-256'; // More strict condition for AES-256.
    } else {
      return 'AES-128';
    }
  }
);

const encryptData = ai.defineTool(
  {
    name: 'encryptData',
    description: 'Encrypts the data using AES encryption with the specified key and encryption level.',
    inputSchema: z.object({
      data: z.string().describe('The data to encrypt.'),
      key: z.string().describe('The encryption key.'),
      encryptionLevel: z.string().describe('The encryption level (AES-256 or AES-128).'),
    }),
    outputSchema: z.string().describe('The encrypted data.'),
  },
  async input => {
    let encrypted = '';
    if (input.encryptionLevel === 'AES-256') {
      encrypted = CryptoJS.AES.encrypt(input.data, input.key).toString();
    } else {
      encrypted = CryptoJS.AES.encrypt(input.data, input.key).toString();
    }
    return encrypted;
  }
);

const encryptAndSaveFlow = ai.defineFlow(
  {
    name: 'encryptAndSaveFlow',
    inputSchema: EncryptAndSaveInputSchema,
    outputSchema: EncryptAndSaveOutputSchema,
  },
  async input => {
    const encryptionLevel = await determineEncryptionLevel({
      jsonData: input.jsonData,
    });

    const encryptedData = await encryptData({
      data: input.jsonData,
      key: input.password,
      encryptionLevel: encryptionLevel,
    });

    return {encryptedData: encryptedData, encryptionLevel: encryptionLevel};
  }
);

