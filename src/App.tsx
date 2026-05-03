/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI } from "@google/genai";
import { 
  Camera, 
  ChevronRight, 
  Download, 
  Image as ImageIcon, 
  Loader2, 
  RefreshCw, 
  Upload,
  User,
  Tag,
  CheckCircle2,
  AlertCircle
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useState, useRef, ChangeEvent } from "react";

// Initialize Gemini AI
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

interface ProductData {
  name: string;
  gender: "male" | "female" | "unisex";
  style: string;
  fabric?: string;
}

interface GeneratedImage {
  id: string;
  url: string;
  angle: string;
}

export default function App() {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [base64Image, setBase64Image] = useState<string | null>(null);
  const [productData, setProductData] = useState<ProductData>({
    name: "",
    gender: "male",
    style: "Professional",
    fabric: ""
  });
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedImages, setGeneratedImages] = useState<GeneratedImage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        setSelectedImage(base64String);
        // Remove the prefix (e.g., "data:image/jpeg;base64,") for the API
        setBase64Image(base64String.split(",")[1]);
      };
      reader.readAsDataURL(file);
    }
  };

  const generateAIAngles = async () => {
    if (!base64Image) return;

    setIsAnalyzing(true);
    setIsGenerating(true);
    setError(null);
    setGeneratedImages([]);

    try {
      // Step 1: Analyze the image to get a detailed description
      const analyzeResponse = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          {
            parts: [
              { text: "Analyze this clothing item in detail. Describe its color, fabric texture, style (e.g., collar type, sleeve length), and any unique patterns. Be extremely specific so another AI can recreate it perfectly." },
              { inlineData: { data: base64Image, mimeType: "image/jpeg" } }
            ]
          }
        ]
      });

      const clothingDescription = analyzeResponse.text;
      console.log("Analysis:", clothingDescription);

      // Step 2: Generate images from different angles
      const angles = [
        { label: "Front View", prompt: `Professional studio photography of a ${productData.gender} model wearing this exactly: ${clothingDescription}. High-resolution, front view, arms at sides, plain light gray background, neutral expression.` },
        { label: "45-Degree Side View", prompt: `Professional textile photography, 45-degree side view of a ${productData.gender} model wearing: ${clothingDescription}. Show the fit and texture clearly. Professional lighting, minimalist background.` },
        { label: "Back View", prompt: `Back view of a ${productData.gender} model wearing: ${clothingDescription}. Professional studio setting, high-detail on fabric and drape.` },
        { label: "Close-up Detail", prompt: `Macro close-up photography of the fabric and stitching of: ${clothingDescription}. Professional quality, shallow depth of field, neutral studio lighting.` },
        { label: "Dynamic Pose", prompt: `Full body fashion editorial shot of a ${productData.gender} model in a dynamic walking pose wearing: ${clothingDescription}. Modern textile industry style, professional photography.` }
      ];

      const newImages: GeneratedImage[] = [];

      // We use gemini-2.5-flash-image for generation as specified in the guidelines
      for (const angle of angles) {
        try {
          const genResponse = await ai.models.generateContent({
            model: "gemini-2.5-flash-image",
            contents: {
              parts: [
                { text: angle.prompt }
              ]
            }
          });

          // Iterating to find the image part
          for (const part of genResponse.candidates?.[0].content.parts || []) {
            if (part.inlineData) {
              newImages.push({
                id: Math.random().toString(36).substr(2, 9),
                url: `data:image/png;base64,${part.inlineData.data}`,
                angle: angle.label
              });
              break;
            }
          }
        } catch (err) {
          console.error(`Failed to generate ${angle.label}:`, err);
        }
      }

      if (newImages.length === 0) {
        throw new Error("Failed to generate any images. The model might be busy or the request was blocked.");
      }

      setGeneratedImages(newImages);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An unexpected error occurred during state generation.");
    } finally {
      setIsAnalyzing(false);
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#1A1A1A] font-sans selection:bg-[#E2E8F0]">
      {/* Header */}
      <header className="border-b border-gray-200 bg-white/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center">
              <Camera className="text-white w-5 h-5" />
            </div>
            <h1 className="font-semibold text-lg tracking-tight">Textile Studio <span className="text-blue-600">AI</span></h1>
          </div>
          <div className="flex items-center gap-4 text-xs font-medium uppercase tracking-widest text-gray-500">
            <span>Production V2.4</span>
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8 h-[calc(100vh-64px)] grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Panel: Upload & Config */}
        <section className="lg:col-span-4 flex flex-col gap-6 overflow-y-auto pr-2 custom-scrollbar">
          
          {/* Upload Section */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
            <h2 className="text-sm font-bold uppercase tracking-wider text-gray-400 mb-4 flex items-center gap-2">
              <Upload size={14} /> 1. Source Image
            </h2>
            
            <div 
              onClick={() => fileInputRef.current?.click()}
              className={`relative aspect-square rounded-xl border-2 border-dashed transition-all cursor-pointer overflow-hidden group
                ${selectedImage ? 'border-transparent' : 'border-gray-200 hover:border-blue-400 hover:bg-blue-50/30'}
              `}
            >
              {selectedImage ? (
                <>
                  <img src={selectedImage} alt="Preview" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <RefreshCw className="text-white animate-spin-reverse" />
                  </div>
                </>
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
                  <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                    <ImageIcon className="text-gray-400 group-hover:text-blue-500" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-medium">Click to upload dress</p>
                    <p className="text-xs text-gray-400">High resolution JPG or PNG</p>
                  </div>
                </div>
              )}
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleImageUpload} 
                className="hidden" 
                accept="image/*"
              />
            </div>
          </div>

          {/* Product Info Section */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
            <h2 className="text-sm font-bold uppercase tracking-wider text-gray-400 mb-4 flex items-center gap-2">
              <Tag size={14} /> 2. Product Details
            </h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase mb-2">Item Name</label>
                <input 
                  type="text" 
                  value={productData.name}
                  onChange={(e) => setProductData({...productData, name: e.target.value})}
                  placeholder="e.g., Premium Cotton Blazer"
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase mb-2">Gender Focus</label>
                <div className="grid grid-cols-2 gap-2">
                  <button 
                    onClick={() => setProductData({...productData, gender: 'male'})}
                    className={`flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wide transition-all
                      ${productData.gender === 'male' ? 'bg-black text-white' : 'bg-gray-100 text-gray-400 hover:bg-gray-200'}
                    `}
                  >
                    <User size={14} /> Male
                  </button>
                  <button 
                    onClick={() => setProductData({...productData, gender: 'female'})}
                    className={`flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wide transition-all
                      ${productData.gender === 'female' ? 'bg-black text-white' : 'bg-gray-100 text-gray-400 hover:bg-gray-200'}
                    `}
                  >
                    <User size={14} /> Female
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase mb-2">Studio Style</label>
                <select 
                  value={productData.style}
                  onChange={(e) => setProductData({...productData, style: e.target.value})}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all font-medium"
                >
                  <option>Professional</option>
                  <option>Minimalist</option>
                  <option>High-Fashion Editorial</option>
                  <option>Urban/Street</option>
                  <option>Direct-to-Consumer</option>
                </select>
              </div>
            </div>

            <button 
              disabled={!selectedImage || isGenerating}
              onClick={generateAIAngles}
              className={`w-full mt-6 py-4 rounded-xl flex items-center justify-center gap-2 font-bold uppercase tracking-widest text-sm transition-all shadow-lg
                ${!selectedImage || isGenerating 
                  ? 'bg-gray-200 text-gray-400 cursor-not-allowed' 
                  : 'bg-blue-600 text-white hover:bg-blue-700 hover:-translate-y-0.5 active:translate-y-0 active:shadow-md'}
              `}
            >
              {isGenerating ? (
                <>
                  <Loader2 className="animate-spin" size={18} />
                  {isAnalyzing ? "Analyzing Fabric..." : "Generating Studio Views..."}
                </>
              ) : (
                <>
                  Generate Angles <ChevronRight size={18} />
                </>
              )}
            </button>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-100 p-4 rounded-xl flex items-start gap-3">
              <AlertCircle className="text-red-500 shrink-0 mt-0.5" size={16} />
              <p className="text-xs text-red-600 font-medium leading-relaxed">{error}</p>
            </div>
          )}
        </section>

        {/* Right Panel: Gallery */}
        <section className="lg:col-span-8 bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden flex flex-col relative">
          
          <div className="p-6 border-b border-gray-100 flex items-center justify-between">
            <div className="space-y-1">
              <h3 className="font-bold text-base tracking-tight">Studio Output</h3>
              <p className="text-xs text-gray-400 font-medium italic">High-fidelity textile photography generated by AI</p>
            </div>
            {generatedImages.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full border border-blue-100">
                  {generatedImages.length} Shots Ready
                </span>
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-6 md:p-8 custom-scrollbar">
            <AnimatePresence mode="popLayout">
              {generatedImages.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {generatedImages.map((img, idx) => (
                    <motion.div
                      key={img.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.1 }}
                      className="group relative"
                    >
                      <div className="aspect-[3/4] rounded-2xl overflow-hidden border border-gray-100 shadow-sm bg-gray-50">
                        <img 
                          src={img.url} 
                          alt={img.angle}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                        />
                        <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/80 via-black/40 to-transparent">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-white bg-white/20 backdrop-blur-md px-2 py-1 rounded-md border border-white/20">
                              {img.angle}
                            </span>
                            <button className="w-8 h-8 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center hover:bg-white text-white hover:text-black transition-all">
                              <Download size={14} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              ) : isGenerating ? (
                <div className="h-full flex flex-col items-center justify-center gap-6 py-20 text-center">
                  <div className="relative">
                    <div className="w-24 h-24 border-4 border-blue-600/20 rounded-full animate-spin border-t-blue-600" />
                    <Camera className="absolute inset-0 m-auto text-blue-600 animate-pulse" size={32} />
                  </div>
                  <div className="space-y-2">
                    <p className="font-bold text-lg">Setting up the Studio</p>
                    <p className="text-sm text-gray-400 max-w-sm">
                      Our vision model is analyzing your garment and preparing multiple professional camera angles...
                    </p>
                  </div>
                  
                  <div className="w-full max-w-xs bg-gray-100 h-1.5 rounded-full overflow-hidden">
                    <motion.div 
                      className="bg-blue-600 h-full"
                      animate={{ x: ["-100%", "100%"] }}
                      transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                    />
                  </div>
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center py-20">
                  <div className="w-20 h-20 bg-gray-50 rounded-3xl flex items-center justify-center mb-6 border border-gray-100">
                    <Camera className="text-gray-300" size={32} />
                  </div>
                  <div className="space-y-4 max-w-xs">
                    <h4 className="font-bold text-xl tracking-tight">No shots captured yet</h4>
                    <p className="text-sm text-gray-400 leading-relaxed">
                      Upload a garment image and click generate to see multiple professional photography angles of your product.
                    </p>
                  </div>
                  
                  <div className="mt-8 grid grid-cols-2 gap-4">
                    <div className="flex items-center gap-2 text-[10px] font-bold text-gray-400 uppercase tracking-widest bg-gray-50 px-3 py-2 rounded-full border border-gray-100">
                      <CheckCircle2 size={12} /> Fabric Analysis
                    </div>
                    <div className="flex items-center gap-2 text-[10px] font-bold text-gray-400 uppercase tracking-widest bg-gray-50 px-3 py-2 rounded-full border border-gray-100">
                      <CheckCircle2 size={12} /> Studio Lighting
                    </div>
                  </div>
                </div>
              )}
            </AnimatePresence>
          </div>

          {/* Status Bar */}
          <div className="bg-gray-50 px-6 py-3 border-t border-gray-100 flex items-center justify-between text-[10px] font-bold uppercase tracking-widest text-gray-400">
            <div className="flex items-center gap-4">
              <span>Engine: Gemini 2.5 Flash Image</span>
              <span>•</span>
              <span>Status: Ready for Capture</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-pulse" />
              Studio Live
            </div>
          </div>
        </section>

      </main>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #E5E7EB;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #D1D5DB;
        }
        @keyframes spin-reverse {
          from { transform: rotate(360deg); }
          to { transform: rotate(0deg); }
        }
        .animate-spin-reverse {
          animation: spin-reverse 1s linear infinite;
        }
      `}</style>
    </div>
  );
}
