import { GoogleGenerativeAI, HarmCategory, HarmBlockThreshold } from '@google/generative-ai';
import { GoogleAuth } from 'google-auth-library';

export interface ModelGenerationRequest {
  model: string;
  prompt: string;
  negativePrompt?: string;
  numberOfImages?: number;
  aspectRatio?: string;
  width?: number;
  height?: number;
  baseImages?: string[]; // URLs for image-to-image generation
}

export interface ModelGenerationResult {
  success: boolean;
  images?: Array<{
    url: string;
    filename: string;
  }>;
  error?: string;
  requestId?: string;
}

class AIModelService {
  private genaiClient: GoogleGenerativeAI;
  private googleAuth: GoogleAuth;

  constructor() {
    // Initialize Google Auth with service account credentials
    this.googleAuth = new GoogleAuth({
      keyFilename: process.env.GOOGLE_APPLICATION_CREDENTIALS,
      scopes: ['https://www.googleapis.com/auth/cloud-platform'],
    });

    // Note: GoogleGenerativeAI still requires an API key for Gemini models
    // If you need to use Gemini with service account, you'll need to get an API key
    const apiKey = process.env.GOOGLE_CLOUD_API_KEY;
    if (apiKey) {
      this.genaiClient = new GoogleGenerativeAI(apiKey);
    } else {
      // Initialize without API key - will fail if Gemini is used
      this.genaiClient = new GoogleGenerativeAI('');
    }
  }

  async generateWithGemini(request: ModelGenerationRequest): Promise<ModelGenerationResult> {
    try {
      console.log('Starting Gemini generation with prompt:', request.prompt.substring(0, 100) + '...');
      
      const model = this.genaiClient.getGenerativeModel({ 
        model: 'gemini-2.5-flash-image-preview' 
      });

      // Prepare content parts
      const parts: any[] = [];
      
      // Add base images if provided
      if (request.baseImages && request.baseImages.length > 0) {
        for (const imageUrl of request.baseImages) {
          parts.push({
            inlineData: {
              mimeType: 'image/jpeg',
              data: await this.fetchImageAsBase64(imageUrl)
            }
          });
        }
      }
      
      // Add text prompt
      parts.push({ text: request.prompt });

      const result = await model.generateContent({
        contents: [{ role: 'user', parts }],
        generationConfig: {
          temperature: 1,
          topP: 0.95,
          maxOutputTokens: 32768,
        },
        safetySettings: [
          {
            category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
            threshold: HarmBlockThreshold.BLOCK_NONE
          },
          {
            category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, 
            threshold: HarmBlockThreshold.BLOCK_NONE
          },
          {
            category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
            threshold: HarmBlockThreshold.BLOCK_NONE
          },
          {
            category: HarmCategory.HARM_CATEGORY_HARASSMENT,
            threshold: HarmBlockThreshold.BLOCK_NONE
          }
        ]
      });

      const response = await result.response;
      const text = response.text();
      
      console.log('Gemini generation completed:', text);
      
      // For now, return a placeholder - in a real implementation,
      // you would extract image URLs from the response
      return {
        success: true,
        images: [
          {
            url: 'https://placeholder-gemini-url.com',
            filename: 'gemini_generated.jpg',
          }
        ],
      };
    } catch (error: any) {
      console.error('Gemini generation error:', error);
      return {
        success: false,
        error: error.message || 'Failed to generate with Gemini',
      };
    }
  }

  async generateWithImagen(request: ModelGenerationRequest): Promise<ModelGenerationResult> {
    try {
      console.log('Starting Imagen generation with prompt:', request.prompt.substring(0, 100) + '...');
      
      const projectId = process.env.GOOGLE_CLOUD_PROJECT_ID;
      const location = process.env.GOOGLE_CLOUD_LOCATION || 'us-central1';
      
      if (!projectId) {
        throw new Error('GOOGLE_CLOUD_PROJECT_ID environment variable is required');
      }
      
      const numberOfImages = request.numberOfImages || 1;
      const aspectRatio = request.aspectRatio || '1:1';
      
      console.log(`Imagen generation creating ${numberOfImages} images with aspect ratio ${aspectRatio}`);
      
      // Get access token using service account credentials
      const client = await this.googleAuth.getClient();
      const accessToken = await client.getAccessToken();
      
      if (!accessToken.token) {
        throw new Error('Failed to obtain access token from service account credentials');
      }
      
      const endpoint = `https://${location}-aiplatform.googleapis.com/v1/projects/${projectId}/locations/${location}/publishers/google/models/imagen-3.0-generate-001:predict`;
      
      const payload = {
        instances: [
          {
            prompt: request.prompt,
          }
        ],
        parameters: {
          sampleCount: numberOfImages,
          aspectRatio: aspectRatio,
          safetySetting: 'block_some',
          personGeneration: 'allow_adult',
        }
      };
      
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken.token}`,
        },
        body: JSON.stringify(payload),
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('Imagen API error:', errorText);
        throw new Error(`Imagen API request failed: ${response.status} - ${errorText}`);
      }
      
      const result = await response.json();
      
      if (!result.predictions || result.predictions.length === 0) {
        throw new Error('No images were generated by Imagen');
      }
      
      // Extract base64 images from predictions
      const images = result.predictions.map((prediction: any, index: number) => {
        const base64Image = prediction.bytesBase64Encoded;
        
        if (!base64Image) {
          throw new Error(`No image data in prediction ${index}`);
        }
        
        // Convert base64 to data URL
        const dataUrl = `data:image/png;base64,${base64Image}`;
        
        return {
          url: dataUrl,
          filename: `imagen_generated_${index}.png`,
        };
      });
      
      console.log(`Successfully generated ${images.length} images with Imagen`);
      
      return {
        success: true,
        images,
      };
    } catch (error: any) {
      console.error('Imagen generation error:', error);
      return {
        success: false,
        error: error.message || 'Failed to generate with Imagen',
      };
    }
  }

  async generateWithSeedream(request: ModelGenerationRequest): Promise<ModelGenerationResult> {
    try {
      const isEdit = request.model === 'seedream-v4-edit';
      const numberOfImages = request.numberOfImages || 1;
      console.log(`Starting Seedream ${isEdit ? 'Edit' : 'V4'} generation with prompt:`, request.prompt.substring(0, 100) + '...');
      console.log(`Generating ${numberOfImages} image(s)`);
      
      const apiKey = process.env.WAVESPEED_API_KEY;
      if (!apiKey) {
        throw new Error('WAVESPEED_API_KEY environment variable is required');
      }

      const size = request.width && request.height 
        ? `${request.width}*${request.height}` 
        : '2048*2048';

      const url = isEdit
        ? 'https://api.wavespeed.ai/api/v3/bytedance/seedream-v4/edit'
        : 'https://api.wavespeed.ai/api/v3/bytedance/seedream-v4';

      const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      };

      // Submit multiple generation requests in parallel
      const generationPromises = Array.from({ length: numberOfImages }, async (_, index) => {
        const payload: any = {
          enable_base64_output: false,
          enable_sync_mode: false,
          prompt: request.prompt,
          size: size
        };

        // Add images for edit mode
        if (isEdit && request.baseImages && request.baseImages.length > 0) {
          payload.images = request.baseImages;
        }

        const response = await fetch(url, {
          method: 'POST',
          headers,
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`API request failed: ${response.status} ${errorText}`);
        }

        const result = await response.json();
        const requestId = result.data.id;
        
        console.log(`Task ${index + 1}/${numberOfImages} submitted. Request ID: ${requestId}`);

        // Poll for results
        const resultUrl = `https://api.wavespeed.ai/api/v3/predictions/${requestId}/result`;
        const resultHeaders = { 'Authorization': `Bearer ${apiKey}` };

        const startTime = Date.now();
        let attempts = 0;
        const maxAttempts = 300; // 5 minutes with 1 second intervals

        while (attempts < maxAttempts) {
          const resultResponse = await fetch(resultUrl, { headers: resultHeaders });
          
          if (!resultResponse.ok) {
            throw new Error(`Result check failed: ${resultResponse.status}`);
          }

          const resultData = await resultResponse.json();
          const status = resultData.data.status;

          if (status === 'completed') {
            const endTime = Date.now();
            const duration = (endTime - startTime) / 1000;
            console.log(`Task ${index + 1}/${numberOfImages} completed in ${duration} seconds.`);
            
            const imageUrl = resultData.data.outputs[0];
            console.log(`Task ${index + 1} completed. URL: ${imageUrl}`);
            
            return {
              url: imageUrl,
              filename: `seedream_generated_${index + 1}.jpg`,
            };
          } else if (status === 'failed') {
            throw new Error(`Task ${index + 1} failed: ${resultData.data.error || 'Unknown error'}`);
          } else {
            if (attempts % 10 === 0) { // Log every 10 seconds
              console.log(`Task ${index + 1}/${numberOfImages} still processing. Status: ${status}`);
            }
            await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1 second
            attempts++;
          }
        }

        throw new Error(`Task ${index + 1} timed out after 5 minutes`);
      });

      // Wait for all generation tasks to complete
      const results = await Promise.all(generationPromises);
      
      console.log(`Successfully generated ${results.length} image(s)`);
      
      return {
        success: true,
        images: results,
      };

    } catch (error: any) {
      console.error('Seedream generation error:', error);
      return {
        success: false,
        error: error.message || 'Failed to generate with Seedream',
      };
    }
  }

  private async fetchImageAsBase64(imageUrl: string): Promise<string> {
    try {
      const response = await fetch(imageUrl);
      const arrayBuffer = await response.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      return buffer.toString('base64');
    } catch (error) {
      console.error('Failed to fetch image:', error);
      throw new Error('Failed to fetch base image');
    }
  }

  async generateImages(request: ModelGenerationRequest): Promise<ModelGenerationResult> {
    console.log(`Generating images with model: ${request.model}`);
    
    switch (request.model) {
      case 'gemini-2.5-flash-image-preview':
        return this.generateWithGemini(request);
      case 'imagen-4-ultra':
        return this.generateWithImagen(request);
      case 'seedream-v4':
        return this.generateWithSeedream(request);
      case 'seedream-v4-edit':
        return this.generateWithSeedream(request);
      default:
        return {
          success: false,
          error: `Unsupported model: ${request.model}`,
        };
    }
  }
}

export const aiModelService = new AIModelService();