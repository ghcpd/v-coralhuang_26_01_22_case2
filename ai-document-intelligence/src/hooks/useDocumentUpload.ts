/**
 * ============================================================================
 * Document Upload Hook
 * ============================================================================
 * 
 * Custom hook managing the document upload and processing lifecycle.
 * Encapsulates all upload logic including validation, processing, and state updates.
 */

import { useCallback, useRef } from 'react';
import { useDocumentIntelligence } from '../context/DocumentIntelligenceContext';
import { 
  validateFile, 
  formatValidationError, 
  processDocument 
} from '../services/mockAI';
import { generateId } from '../utils/helpers';
import type { Document, DocumentFormat, ProcessingState } from '../types';

interface UploadResult {
  success: boolean;
  documentId?: string;
  error?: string;
}

interface UseDocumentUploadReturn {
  uploadFile: (file: File) => Promise<UploadResult>;
  uploadFiles: (files: FileList | File[]) => Promise<UploadResult[]>;
  processNextInQueue: () => void;
  isProcessing: boolean;
}

export function useDocumentUpload(): UseDocumentUploadReturn {
  const { 
    state,
    addDocument, 
    setProcessingState, 
    setAnalysis,
    updateDocument,
  } = useDocumentIntelligence();

  const processingRef = useRef<Set<string>>(new Set());

  /**
   * Uploads a single file and initiates processing.
   */
  const uploadFile = useCallback(async (file: File): Promise<UploadResult> => {
    // Validate file
    const validation = validateFile(file);
    if (!validation.isValid) {
      return {
        success: false,
        error: formatValidationError(validation.error!),
      };
    }

    // Create document record
    const documentId = generateId();
    const now = new Date();
    
    const initialState: ProcessingState = {
      status: 'queued',
      queuePosition: state.processingQueue.length,
      enqueuedAt: now,
      estimatedStartTime: new Date(now.getTime() + state.processingQueue.length * 5000),
    };

    const document: Document = {
      id: documentId,
      fileName: file.name,
      fileType: file.name.split('.').pop()!.toLowerCase() as DocumentFormat,
      fileSize: file.size,
      uploadTimestamp: now,
      lastModified: new Date(file.lastModified),
      content: null,
      processingState: initialState,
      analysis: null,
    };

    // Add document to state
    addDocument(document);

    // Read file content
    try {
      const content = await readFileContent(file);
      updateDocument(documentId, { content });
      
      // Start processing (will be queued if others are processing)
      startProcessing(documentId, { ...document, content });
    } catch (error) {
      setProcessingState(documentId, {
        status: 'failed',
        startedAt: now,
        failedAt: new Date(),
        error: {
          code: 'READ_ERROR',
          message: 'Failed to read file content',
          phase: 'parsing',
          details: error instanceof Error ? error.message : 'Unknown error',
        },
        retryable: true,
        retryCount: 0,
      });
      return {
        success: false,
        documentId,
        error: 'Failed to read file content',
      };
    }

    return {
      success: true,
      documentId,
    };
  }, [state.processingQueue.length, addDocument, updateDocument, setProcessingState]);

  /**
   * Uploads multiple files.
   */
  const uploadFiles = useCallback(async (files: FileList | File[]): Promise<UploadResult[]> => {
    const fileArray = Array.from(files);
    const results: UploadResult[] = [];

    for (const file of fileArray) {
      const result = await uploadFile(file);
      results.push(result);
      // Small delay between uploads for UI feedback
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    return results;
  }, [uploadFile]);

  /**
   * Starts processing a document.
   */
  const startProcessing = useCallback(async (documentId: string, document: Document) => {
    if (processingRef.current.has(documentId)) {
      return; // Already processing
    }

    processingRef.current.add(documentId);

    await processDocument(
      document,
      document.content || '',
      {
        onStateChange: (newState) => {
          setProcessingState(documentId, newState);
        },
        onAnalysisComplete: (analysis) => {
          setAnalysis(documentId, analysis);
          processingRef.current.delete(documentId);
        },
        onError: (error) => {
          console.error('Processing error:', error);
          processingRef.current.delete(documentId);
        },
      }
    );
  }, [setProcessingState, setAnalysis]);

  /**
   * Process next document in queue.
   */
  const processNextInQueue = useCallback(() => {
    const nextDoc = state.documents.find(
      doc => doc.processingState.status === 'queued' && 
             doc.content !== null &&
             !processingRef.current.has(doc.id)
    );

    if (nextDoc) {
      startProcessing(nextDoc.id, nextDoc);
    }
  }, [state.documents, startProcessing]);

  return {
    uploadFile,
    uploadFiles,
    processNextInQueue,
    isProcessing: processingRef.current.size > 0,
  };
}

/**
 * Reads file content as text.
 */
async function readFileContent(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (event) => {
      const content = event.target?.result as string;
      resolve(content);
    };
    
    reader.onerror = () => {
      reject(new Error('Failed to read file'));
    };
    
    reader.readAsText(file);
  });
}
