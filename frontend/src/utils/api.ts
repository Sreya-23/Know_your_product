const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

// Types
export interface UploadResponse {
  job_id: string;
  status: string;
  message: string;
}

export interface JobStatus {
  status: 'pending' | 'processing' | 'completed' | 'failed';
  filename?: string;
  file_type?: string;
  text?: string;
  chunks_count?: number;
  error?: string;
}

export interface ChatRequest {
  message: string;
  job_id?: string;
}

export interface ChatResponse {
  reply: string;
  sources: Array<{
    text: string;
    score: number;
    metadata: any;
  }>;
}

export interface SummaryResponse {
  job_id: string;
  title: string;
  summary: string;
  tags: string[];
  confidence: number;
  metadata: any;
  created_at: string;
}

// API Functions
export const api = {
  // Upload file
  async uploadFile(file: File): Promise<UploadResponse> {
    console.log("🌐 API: Uploading file to:", `${API_BASE_URL}/api/upload`);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch(`${API_BASE_URL}/api/upload`, {
        method: 'POST',
        body: formData,
      });

      console.log("🌐 API: Response status:", response.status);

      if (!response.ok) {
        const error = await response.json();
        console.error("🌐 API: Error response:", error);
        throw new Error(error.detail || 'Upload failed');
      }

      const data = await response.json();
      console.log("🌐 API: Success response:", data);
      return data;
    } catch (error) {
      console.error("🌐 API: Fetch error:", error);
      throw error;
    }
  },

  // Get job status
  async getJobStatus(jobId: string): Promise<JobStatus> {
    const response = await fetch(`${API_BASE_URL}/api/upload/status/${jobId}`);

    if (!response.ok) {
      throw new Error('Failed to fetch job status');
    }

    return response.json();
  },

  // Get all jobs
  async getAllJobs() {
    const response = await fetch(`${API_BASE_URL}/api/jobs`);

    if (!response.ok) {
      throw new Error('Failed to fetch jobs');
    }

    return response.json();
  },

  // Get product summary
  async getSummary(jobId: string): Promise<SummaryResponse> {
    const response = await fetch(`${API_BASE_URL}/api/summary/${jobId}`);

    if (!response.ok) {
      throw new Error('Failed to fetch summary');
    }

    return response.json();
  },

  // Send chat message
  async sendChatMessage(message: string, jobId?: string): Promise<ChatResponse> {
    const response = await fetch(`${API_BASE_URL}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message,
        job_id: jobId,
      }),
    });

    if (!response.ok) {
      throw new Error('Failed to send chat message');
    }

    return response.json();
  },

  // Search
  async search(query: string) {
    const response = await fetch(`${API_BASE_URL}/api/search?q=${encodeURIComponent(query)}`);

    if (!response.ok) {
      throw new Error('Search failed');
    }

    return response.json();
  },
};