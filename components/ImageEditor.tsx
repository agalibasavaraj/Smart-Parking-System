import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { GoogleGenAI, Modality } from '@google/genai';
import { ArrowLeft, Sparkles, UploadCloud, X, Loader, ImageEdit } from './Icons';

// Helper to convert file to base64 string and get mimeType for the API
const fileToGenerativePart = (file: File): Promise<{
  inlineData: { data: string; mimeType: string };
}> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      const data = result.split(',')[1];
      const mimeType = result.split(';')[0].split(':')[1];
      if (!data || !mimeType) {
          reject(new Error("Invalid file format"));
          return;
      }
      resolve({ inlineData: { data, mimeType } });
    };
    reader.onerror = (error) => reject(error);
  });
};

interface ImageEditorProps {
  onNavigateToDashboard: () => void;
}

const ImageEditor: React.FC<ImageEditorProps> = ({ onNavigateToDashboard }) => {
  const [originalImage, setOriginalImage] = useState<string | null>(null);
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [editedImage, setEditedImage] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeTab, setActiveTab] = useState<'original' | 'edited'>('original');
  const examplePrompts = ["Add a retro filter", "Make it look like a watercolor painting", "Remove the person in the background", "Change the season to winter"];

  const handleImageUpload = (file: File | null) => {
    if (file) {
      setOriginalFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setOriginalImage(reader.result as string);
        setEditedImage(null);
        setError(null);
        setActiveTab('original');
      };
      reader.readAsDataURL(file);
    }
  };

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleImageUpload(e.target.files?.[0] || null);
  };
  
  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleImageUpload(e.dataTransfer.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const clearImage = () => {
    setOriginalImage(null);
    setOriginalFile(null);
    setEditedImage(null);
    setError(null);
    setPrompt('');
    if (fileInputRef.current) {
        fileInputRef.current.value = "";
    }
  };

  const handleGenerate = async () => {
    if (!originalFile || !prompt) {
      setError('Please upload an image and enter a prompt.');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const imagePart = await fileToGenerativePart(originalFile);
      const textPart = { text: prompt };

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: { parts: [imagePart, textPart] },
        config: {
          responseModalities: [Modality.IMAGE],
        },
      });

      let foundImage = false;
      if (response.candidates && response.candidates[0] && response.candidates[0].content && response.candidates[0].content.parts) {
        for (const part of response.candidates[0].content.parts) {
            if (part.inlineData) {
                const { data, mimeType } = part.inlineData;
                setEditedImage(`data:${mimeType};base64,${data}`);
                setActiveTab('edited');
                foundImage = true;
                break;
            }
        }
      }

      if (!foundImage) {
        setError('The model did not return an image. Try a different prompt.');
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'An unexpected error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };
  
  const displayImage = activeTab === 'edited' && editedImage ? editedImage : originalImage;

  return (
    <motion.div
      className="flex flex-col h-screen p-4 gap-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <header className="flex-shrink-0 bg-gray-800/50 p-4 rounded-lg flex justify-between items-center">
        <div className="flex items-center gap-4">
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={onNavigateToDashboard}
            className="p-2 text-gray-400 hover:text-white transition-colors"
            aria-label="Back to Dashboard"
          >
            <ArrowLeft className="w-6 h-6" />
          </motion.button>
          <div className="flex items-center gap-3">
            <ImageEdit className="w-8 h-8 text-emerald-400" />
            <h1 className="text-xl font-bold">AI Image Editor</h1>
          </div>
        </div>
      </header>
      
      <main className="flex-grow flex flex-col md:flex-row gap-4 overflow-hidden">
        {/* Image Panel */}
        <div className="flex-grow md:w-2/3 bg-gray-800/50 rounded-lg flex flex-col items-center justify-center p-4 relative overflow-hidden">
          <AnimatePresence>
            {isLoading && (
              <motion.div
                key="loader"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-black/70 z-20 flex flex-col items-center justify-center"
              >
                <Loader className="w-12 h-12 animate-spin text-emerald-400" />
                <p className="mt-4 text-gray-300">Generating your image...</p>
              </motion.div>
            )}
          </AnimatePresence>
          
          <AnimatePresence mode="wait">
            {!originalImage ? (
              <motion.div
                key="upload"
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="w-full h-full flex flex-col items-center justify-center"
              >
                <div 
                  className="w-full h-full border-4 border-dashed border-gray-600 rounded-lg flex flex-col items-center justify-center text-gray-400 cursor-pointer hover:border-emerald-500 hover:text-emerald-400 transition-colors"
                  onClick={() => fileInputRef.current?.click()}
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                >
                  <UploadCloud className="w-16 h-16 mb-4" />
                  <h2 className="text-xl font-semibold">Upload an Image</h2>
                  <p className="text-sm">Drag & drop or click to select a file</p>
                </div>
                <input type="file" ref={fileInputRef} onChange={onFileChange} accept="image/*" className="hidden" />
              </motion.div>
            ) : (
              <motion.div
                key="viewer"
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="w-full h-full flex flex-col"
              >
                <div className="flex-shrink-0 flex items-center justify-between p-2">
                    {editedImage && (
                        <div className="flex space-x-1 bg-gray-900 p-1 rounded-lg">
                            <button onClick={() => setActiveTab('original')} className={`px-3 py-1 text-sm rounded-md transition ${activeTab === 'original' ? 'bg-emerald-600 text-white' : 'text-gray-300'}`}>Original</button>
                            <button onClick={() => setActiveTab('edited')} className={`px-3 py-1 text-sm rounded-md transition ${activeTab === 'edited' ? 'bg-emerald-600 text-white' : 'text-gray-300'}`}>Edited</button>
                        </div>
                    )}
                    <div className="flex-grow"></div>
                    <button onClick={clearImage} className="p-2 text-gray-500 hover:text-white transition-colors" aria-label="Clear Image"><X className="w-5 h-5"/></button>
                </div>
                <div className="flex-grow flex items-center justify-center relative overflow-hidden">
                    <AnimatePresence mode="wait">
                        <motion.img 
                            key={displayImage}
                            src={displayImage || ''} 
                            alt={activeTab} 
                            className="max-w-full max-h-full object-contain rounded-lg"
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            transition={{ duration: 0.3 }}
                        />
                    </AnimatePresence>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        
        {/* Controls Panel */}
        <div className="md:w-1/3 bg-gray-800/50 rounded-lg p-6 flex flex-col">
          <div className="flex items-center gap-3 mb-4">
            <Sparkles className="w-6 h-6 text-amber-400" />
            <h2 className="text-lg font-bold">Edit with AI</h2>
          </div>
          <p className="text-sm text-gray-400 mb-4">Describe the changes you want to make to your image.</p>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="e.g., Add a retro filter, make the sky look like a sunset..."
            className="w-full h-32 bg-gray-700 border border-gray-600 rounded-md p-3 text-sm placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 resize-none"
            disabled={!originalImage || isLoading}
          />
          <div className="mt-2 mb-4">
            <p className="text-xs text-gray-500 mb-2">Try an example:</p>
            <div className="flex flex-wrap gap-2">
              {examplePrompts.map(p => (
                <button 
                  key={p}
                  onClick={() => setPrompt(p)}
                  className="px-2 py-1 bg-gray-700 hover:bg-gray-600 text-gray-300 text-xs rounded-full transition-colors disabled:opacity-50"
                  disabled={!originalImage || isLoading}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
          
          <div className="flex-grow"></div>
          
          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="bg-red-500/20 text-red-300 text-sm p-3 rounded-lg mb-4"
              >
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          <motion.button
            onClick={handleGenerate}
            disabled={!originalImage || !prompt || isLoading}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="w-full bg-emerald-600 text-white font-bold py-3 px-4 rounded-lg transition-colors
              disabled:bg-gray-700 disabled:text-gray-500 disabled:cursor-not-allowed
              hover:bg-emerald-700"
          >
            {isLoading ? "Generating..." : "Generate Image"}
          </motion.button>
        </div>
      </main>
    </motion.div>
  );
};

export default ImageEditor;