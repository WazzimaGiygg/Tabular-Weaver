'use server';

import { encryptAndSave } from '@/ai/flows/encrypted-save-optimal-level';
import type { EncryptAndSaveInput, EncryptAndSaveOutput } from '@/ai/flows/encrypted-save-optimal-level';

type EncryptResult = {
  success: true;
  data: EncryptAndSaveOutput;
} | {
  success: false;
  error: string;
};

export async function handleEncrypt(input: EncryptAndSaveInput): Promise<EncryptResult> {
  try {
    const result = await encryptAndSave(input);
    return { success: true, data: result };
  } catch (error) {
    console.error('Encryption failed:', error);
    // Check if error is an instance of Error to safely access message property
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred during the encryption process.';
    return { success: false, error: errorMessage };
  }
}
