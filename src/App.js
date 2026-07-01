import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Upload, ArrowRight, MoveRight } from 'lucide-react';

const ResumeCritic = () => {
  const [file, setFile] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState('home');
  const [titleNumber, setTitleNumber] = useState(0);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [currentTip, setCurrentTip] = useState(0);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const fileInputRef = useRef(null);

  const titles = useMemo(
    () => ["perfect", "powerful", "winning", "standout", "professional"],
    []
  );

  const loadingTips = [
    {
      title: "ATS Optimization 🤖",
      tip: "Use standard section headings like 'Work Experience' and 'Education' to help ATS systems parse your resume correctly."
    },
    {
      title: "Keyword Magic 🔑",
      tip: "Mirror keywords from job descriptions in your resume. Use industry-specific terms and skills mentioned in postings."
    },
    {
      title: "Format Matters 📄",
      tip: "Stick to simple, clean layouts. Avoid tables, graphics, or complex formatting that can confuse ATS systems."
    },
    {
      title: "Quantify Impact 📊",
      tip: "Use numbers to show your achievements: 'Increased sales by 25%' is better than 'Improved sales performance'."
    },
    {
      title: "Contact Info 📞",
      tip: "Always include your phone number, email, and LinkedIn profile. Make sure they're at the top of your resume."
    },
    {
      title: "Skills Section 🎯",
      tip: "Create a dedicated skills section with both hard and soft skills relevant to your target role."
    }
  ];

  // Mouse tracking for custom cursor
  useEffect(() => {
    const handleMouseMove = (e) => {
      setMousePosition({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  // Title animation
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (titleNumber === titles.length - 1) {
        setTitleNumber(0);
      } else {
        setTitleNumber(titleNumber + 1);
      }
    }, 2000);
    return () => clearTimeout(timeoutId);
  }, [titleNumber, titles]);

  // Loading progress and tips
  useEffect(() => {
    if (loading) {
      setLoadingProgress(0);
      setCurrentTip(0);
      
      const progressInterval = setInterval(() => {
        setLoadingProgress(prev => {
          if (prev >= 100) {
            clearInterval(progressInterval);
            return 100;
          }
          return prev + 1;
        });
      }, 150);

      const tipInterval = setInterval(() => {
        setCurrentTip(prev => (prev + 1) % loadingTips.length);
      }, 3000);

      return () => {
        clearInterval(progressInterval);
        clearInterval(tipInterval);
      };
    }
  }, [loading]);

  const handleFileSelect = (selectedFile) => {
    const validTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/msword'];
    
    if (!validTypes.includes(selectedFile.type)) {
      setError('Please upload a PDF or Word document');
      return;
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      setError('File size must be less than 5MB');
      return;
    }

    setFile(selectedFile);
    setError(null);
    setCurrentPage('upload');
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) {
      handleFileSelect(droppedFile);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const analyzeResume = async () => {
    if (!file) return;

    setLoading(true);
    setError(null);
    setCurrentPage('loading');

    try {
      const base64Data = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const base64 = reader.result.split(",")[1];
          resolve(base64);
        };
        reader.onerror = () => reject(new Error("Failed to read file"));
        reader.readAsDataURL(file);
      });

      const mediaType = file.type;
      
      const prompt = `You are an expert resume reviewer and career coach. Analyze this resume comprehensively and provide detailed feedback.

Please respond with a JSON object in the following format:
{
  "overallScore": number (1-100),
  "summary": "Brief overall assessment",
  "strengths": ["strength1", "strength2", ...],
  "weaknesses": ["weakness1", "weakness2", ...],
  "improvements": ["improvement1", "improvement2", ...],
  "atsScore": number (1-100),
  "sections": {
    "format": {
      "score": number (1-100),
      "feedback": "detailed feedback"
    },
    "content": {
      "score": number (1-100), 
      "feedback": "detailed feedback"
    },
    "keywords": {
      "score": number (1-100),
      "feedback": "detailed feedback"
    },
    "experience": {
      "score": number (1-100),
      "feedback": "detailed feedback"
    }
  },
  "recommendations": ["rec1", "rec2", ...]
}

Your entire response MUST be a single, valid JSON object. DO NOT include any text outside the JSON structure.`;

      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 2000,
          messages: [
            {
              role: "user",
              content: [
                {
                  type: "document",
                  source: {
                    type: "base64",
                    media_type: mediaType,
                    data: base64Data,
                  },
                },
                {
                  type: "text",
                  text: prompt,
                },
              ],
            },
          ],
        }),
      });

      if (!response.ok) {
        throw new Error(`Analysis failed: ${response.status}`);
      }

      const data = await response.json();
      let responseText = data.content[0].text;
      responseText = responseText.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
      
      const analysisResult = JSON.parse(responseText);
      setAnalysis(analysisResult);
      setCurrentPage('results');

    } catch (error) {
      console.error("Error analyzing resume:", error);
      setError("Failed to analyze resume. Please try again.");
      setCurrentPage('upload');
    } finally {
      setLoading(false);
    }
  };

  // Custom Components
  const StarBorder = ({ children, className, onClick, disabled }) => (
    <button
      className={`relative inline-block overflow-hidden rounded-2xl group ${className} ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
      onClick={onClick}
      disabled={disabled}
    >
      <div className="absolute inset-0 rounded-2xl">
        <div className="absolute w-full h-full opacity-30">
          <div 
            className="absolute w-[300%] h-[50%] bottom-[-11px] right-[-250%] rounded-full"
            style={{
              background: 'radial-gradient(circle, rgba(255,255,255,0.6), transparent 10%)',
              animation: 'star-move-bottom 6s linear infinite'
            }}
          />
          <div 
            className="absolute w-[300%] h-[50%] top-[-10px] left-[-250%] rounded-full"
            style={{
              background: 'radial-gradient(circle, rgba(255,255,255,0.6), transparent 10%)',
              animation: 'star-move-top 6s linear infinite'
            }}
          />
        </div>
      </div>
      <div className="relative z-10 bg-white bg-opacity-10 backdrop-blur-sm border border-white border-opacity-20 rounded-2xl">
        {children}
      </div>
    </button>
  );

  const GlassCard = ({ children, className, hover = true }) => (
    <div className={`relative overflow-hidden rounded-3xl group ${className}`}>
      <div className="absolute inset-0">
        <div className="absolute w-full h-full opacity-20">
          <div 
            className="absolute w-[200%] h-[50%] bottom-[-11px] right-[-150%] rounded-full"
            style={{
              background: 'radial-gradient(circle, rgba(255,255,255,0.3), transparent 20%)',
              animation: 'star-move-bottom 8s linear infinite'
            }}
          />
          <div 
            className="absolute w-[200%] h-[50%] top-[-10px] left-[-150%] rounded-full"
            style={{
              background: 'radial-gradient(circle, rgba(255,255,255,0.3), transparent 20%)',
              animation: 'star-move-top 8s linear infinite'
            }}
          />
        </div>
      </div>
      <div className="relative z-10 bg-white bg-opacity-5 backdrop-blur-sm border border-white border-opacity-20 rounded-3xl h-full">
        {children}
      </div>
    </div>
  );

  const CustomCursor = () => (
    <div
      className="fixed w-6 h-6 pointer-events-none z-[9999] mix-blend-difference transition-all duration-100 ease-out"
      style={{
        left: mousePosition.x - 12,
        top: mousePosition.y - 12,
      }}
    >
      <div className="w-full h-full bg-white rounded-full opacity-80"></div>
    </div>
  );

  // Page Components
  const HomePage = () => (
    <div className="min-h-screen flex flex-col justify-center items-center px-6">
      <div className="container mx-auto">
        <div className="flex gap-8 py-20 lg:py-40 items-center justify-center flex-col">
          <div>
            <StarBorder className="text-sm font-light">
              <div className="px-4 py-2 flex items-center text-white">
                AI-Powered Resume Analysis <MoveRight className="w-4 h-4 ml-2" />
              </div>
            </StarBorder>
          </div>
          
          <div className="flex gap-4 flex-col">
            <h1 className="text-5xl md:text-7xl max-w-3xl tracking-tighter text-center font-light">
              <span className="text-white">Get your</span>
              <span className="relative flex w-full justify-center overflow-hidden text-center md:pb-4 md:pt-1">
                &nbsp;
                {titles.map((title, index) => (
                  <span
                    key={index}
                    className={`absolute font-normal transition-all duration-500 ease-in-out transform text-white ${
                      titleNumber === index
                        ? 'translate-y-0 opacity-100'
                        : titleNumber > index 
                          ? '-translate-y-full opacity-0' 
                          : 'translate-y-full opacity-0'
                    }`}
                  >
                    {title}
                  </span>
                ))}
              </span>
              <span className="text-white">resume</span>
            </h1>
            <p className="text-lg md:text-xl leading-relaxed tracking-tight text-white text-opacity-70 max-w-2xl text-center font-light">
              Beat ATS systems, land more interviews, and get your dream job. 
              Our AI analyzes your resume like a hiring manager and gives you actionable feedback.
            </p>
          </div>
          
          <div className="flex flex-row gap-3">
            <StarBorder onClick={() => setCurrentPage('upload')}>
              <div className="px-6 py-3 bg-white text-black rounded-2xl font-light flex items-center">
                Try Now <ArrowRight className="w-4 h-4 ml-2" />
              </div>
            </StarBorder>
            
            <StarBorder>
              <div className="px-6 py-3 font-light flex items-center text-white">
                Learn More <MoveRight className="w-4 h-4 ml-2" />
              </div>
            </StarBorder>
          </div>
        </div>
      </div>
    </div>
  );

  const LoadingPage = () => (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="text-center max-w-2xl mx-auto px-6">
        {/* Progress Circle */}
        <div className="relative w-32 h-32 mx-auto mb-12">
          <svg className="w-32 h-32 transform -rotate-90" viewBox="0 0 120 120">
            <circle
              cx="60"
              cy="60"
              r="54"
              stroke="rgba(255,255,255,0.2)"
              strokeWidth="8"
              fill="transparent"
            />
            <circle
              cx="60"
              cy="60"
              r="54"
              stroke="white"
              strokeWidth="8"
              fill="transparent"
              strokeDasharray={`${2 * Math.PI * 54}`}
              strokeDashoffset={`${2 * Math.PI * 54 * (1 - loadingProgress / 100)}`}
              className="transition-all duration-300 ease-out"
              strokeLinecap="round"
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-2xl font-light text-white">{Math.round(loadingProgress)}%</span>
          </div>
        </div>

        {/* Current Tip */}
        <GlassCard className="p-8 transition-all duration-500" hover={false}>
          <div className="flex items-center justify-center mb-4">
            <h3 className="text-2xl font-light text-white text-center">
              {loadingTips[currentTip].title}
            </h3>
          </div>
          <p className="text-lg text-white text-opacity-80 font-light leading-relaxed text-center">
            {loadingTips[currentTip].tip}
          </p>
        </GlassCard>

        {/* Status */}
        <p className="text-white text-opacity-60 font-light mt-8 text-center">
          Analyzing your resume with AI magic... ✨
        </p>
      </div>
    </div>
  );

  const UploadPage = () => (
    <div className="min-h-screen flex flex-col justify-center items-center px-6">
      <div className="max-w-2xl mx-auto w-full">
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-light text-white mb-4 tracking-tight">
            Upload Resume
          </h2>
          <p className="text-xl text-white text-opacity-70 font-light">
            Drop your file and let AI do the magic ✨
          </p>
        </div>

        <GlassCard className="p-12 text-center mb-8">
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-white border-opacity-30 rounded-2xl p-8 hover:border-opacity-50 transition-all duration-300"
          >
            <div className="text-6xl mb-6">📄</div>
            <h3 className="text-2xl font-light text-white mb-3">
              {file ? file.name : 'Drop your resume here'}
            </h3>
            <p className="text-white text-opacity-60 font-light mb-2">
              or click to browse
            </p>
            <p className="text-sm text-white text-opacity-40 font-light">
              PDF or Word • Max 5MB
            </p>
            
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.doc,.docx"
              onChange={(e) => e.target.files[0] && handleFileSelect(e.target.files[0])}
              className="hidden"
            />
          </div>
        </GlassCard>

        {error && (
          <GlassCard className="mb-6 p-4" hover={false}>
            <div className="flex items-center">
              <span className="text-2xl mr-3">⚠️</span>
              <span className="text-white font-light">{error}</span>
            </div>
          </GlassCard>
        )}

        {file && (
          <div className="text-center">
            <GlassCard className="p-6 mb-6" hover={false}>
              <div className="flex items-center justify-center mb-4">
                <span className="text-2xl mr-3">📝</span>
                <span className="text-white font-light">{file.name}</span>
              </div>
              
              <StarBorder 
                onClick={analyzeResume}
                disabled={loading}
              >
                <div className="px-8 py-3 bg-white text-black rounded-2xl font-light flex items-center justify-center">
                  {loading ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-black mr-3"></div>
                      <span>Analyzing magic...</span>
                    </>
                  ) : (
                    <>
                      <span className="text-xl mr-3">🚀</span>
                      <span>Analyze Resume</span>
                    </>
                  )}
                </div>
              </StarBorder>
            </GlassCard>

            <p className="text-white text-opacity-50 text-sm font-light mt-4">
              🔒 Your file is automatically deleted within 24 hours for privacy
            </p>
          </div>
        )}
      </div>
    </div>
  );

  const ResultsPage = () => (
    <div className="min-h-screen py-12 px-6">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-light text-white mb-4 tracking-tight">
            Your Results
          </h2>
          <p className="text-xl text-white text-opacity-70 font-light">
            {analysis?.summary} ✨
          </p>
        </div>

        {/* Bento Grid Layout */}
        <div className="grid grid-cols-1 md:grid-cols-6 lg:grid-cols-12 gap-6 mb-12">
          
          {/* Overall Score - Large */}
          <GlassCard className="md:col-span-3 lg:col-span-4 p-8">
            <div className="text-center">
              <div className="text-6xl mb-4">🎯</div>
              <div className="text-5xl font-light text-white mb-2">{analysis?.overallScore}</div>
              <p className="text-white text-opacity-70 font-light">Overall Score</p>
            </div>
          </GlassCard>

          {/* ATS Score */}
          <GlassCard className="md:col-span-2 lg:col-span-3 p-6">
            <div className="text-center">
              <div className="text-4xl mb-3">🤖</div>
              <div className="text-3xl font-light text-white mb-2">{analysis?.atsScore}</div>
              <p className="text-white text-opacity-70 font-light text-sm">ATS Compatible</p>
            </div>
          </GlassCard>

          {/* Format Score */}
          <GlassCard className="md:col-span-1 lg:col-span-2 p-6">
            <div className="text-center">
              <div className="text-3xl mb-3">🎨</div>
              <div className="text-2xl font-light text-white mb-2">{analysis?.sections?.format?.score}</div>
              <p className="text-white text-opacity-70 font-light text-xs">Format</p>
            </div>
          </GlassCard>

          {/* Content Score */}
          <GlassCard className="md:col-span-1 lg:col-span-2 p-6">
            <div className="text-center">
              <div className="text-3xl mb-3">📝</div>
              <div className="text-2xl font-light text-white mb-2">{analysis?.sections?.content?.score}</div>
              <p className="text-white text-opacity-70 font-light text-xs">Content</p>
            </div>
          </GlassCard>

          {/* Keywords Score */}
          <GlassCard className="md:col-span-1 lg:col-span-1 p-6">
            <div className="text-center">
              <div className="text-2xl mb-2">🔑</div>
              <div className="text-xl font-light text-white mb-1">{analysis?.sections?.keywords?.score}</div>
              <p className="text-white text-opacity-70 font-light text-xs">Keywords</p>
            </div>
          </GlassCard>

          {/* Strengths */}
          <GlassCard className="md:col-span-3 lg:col-span-6 p-8">
            <div className="flex items-center mb-6">
              <span className="text-3xl mr-3">💪</span>
              <h3 className="text-2xl font-light text-white">Strengths</h3>
            </div>
            <div className="space-y-4 max-h-64 overflow-y-auto">
              {analysis?.strengths?.map((strength, index) => (
                <div key={index} className="flex items-start">
                  <span className="text-green-400 mr-3 mt-1">•</span>
                  <span className="text-white text-opacity-80 font-light leading-relaxed">{strength}</span>
                </div>
              ))}
            </div>
          </GlassCard>

          {/* Improvements */}
          <GlassCard className="md:col-span-3 lg:col-span-6 p-8">
            <div className="flex items-center mb-6">
              <span className="text-3xl mr-3">🎯</span>
              <h3 className="text-2xl font-light text-white">Improvements</h3>
            </div>
            <div className="space-y-4 max-h-64 overflow-y-auto">
              {analysis?.improvements?.map((improvement, index) => (
                <div key={index} className="flex items-start">
                  <span className="text-yellow-400 mr-3 mt-1">•</span>
                  <span className="text-white text-opacity-80 font-light leading-relaxed">{improvement}</span>
                </div>
              ))}
            </div>
          </GlassCard>

          {/* Detailed Analysis - Full Width */}
          <GlassCard className="md:col-span-6 lg:col-span-12 p-8">
            <div className="flex items-center mb-8">
              <span className="text-3xl mr-3">🔍</span>
              <h3 className="text-2xl font-light text-white">Detailed Analysis</h3>
            </div>
            
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {Object.entries(analysis?.sections || {}).map(([section, data]) => (
                <div key={section} className="bg-white bg-opacity-5 border border-white border-opacity-10 rounded-2xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="font-light text-white text-lg capitalize">{section}</h4>
                    <span className="px-3 py-1 rounded-full bg-white bg-opacity-10 text-white text-sm font-light">
                      {data.score}/100
                    </span>
                  </div>
                  <p className="text-white text-opacity-70 font-light leading-relaxed text-sm">{data.feedback}</p>
                </div>
              ))}
            </div>
          </GlassCard>

          {/* Recommendations - Full Width */}
          <GlassCard className="md:col-span-6 lg:col-span-12 p-8">
            <div className="flex items-center mb-8">
              <span className="text-3xl mr-3">💡</span>
              <h3 className="text-2xl font-light text-white">Recommendations</h3>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              {analysis?.recommendations?.map((rec, index) => (
                <div key={index} className="flex items-start p-4 bg-white bg-opacity-5 border border-white border-opacity-10 rounded-2xl">
                  <span className="text-white text-opacity-60 font-light mr-4 mt-1 min-w-[24px]">{index + 1}.</span>
                  <span className="text-white text-opacity-80 font-light leading-relaxed">{rec}</span>
                </div>
              ))}
            </div>
          </GlassCard>
        </div>

        <div className="text-center">
          <StarBorder 
            onClick={() => {
              setFile(null);
              setAnalysis(null);
              setError(null);
              setCurrentPage('home');
            }}
          >
            <div className="px-8 py-4 font-light text-white">
              Try Another Resume
            </div>
          </StarBorder>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Global Styles */}
      <style>
        {`
          * {
            cursor: none !important;
          }
          
          @keyframes star-move-bottom {
            0% { transform: translateX(-100%); }
            100% { transform: translateX(100%); }
          }
          
          @keyframes star-move-top {
            0% { transform: translateX(100%); }
            100% { transform: translateX(-100%); }
          }
          
          @keyframes mesh-move {
            0%, 100% { 
              transform: translate(0%, 0%) rotate(0deg); 
            }
            33% { 
              transform: translate(30%, -30%) rotate(120deg); 
            }
            66% { 
              transform: translate(-20%, 20%) rotate(240deg); 
            }
          }
        `}
      </style>

      <div className="min-h-screen relative overflow-hidden">
        {/* Custom Cursor */}
        <CustomCursor />

        {/* Animated Mesh Gradient Background */}
        <div className="fixed inset-0">
          <div className="absolute inset-0 bg-gradient-to-br from-gray-900 via-black to-gray-800"></div>
          <div 
            className="absolute inset-0 opacity-30"
            style={{
              background: `
                radial-gradient(circle at 20% 80%, rgba(120, 119, 198, 0.3) 0%, transparent 50%),
                radial-gradient(circle at 80% 20%, rgba(255, 119, 198, 0.3) 0%, transparent 50%),
                radial-gradient(circle at 40% 40%, rgba(120, 219, 255, 0.2) 0%, transparent 50%)
              `,
              animation: 'mesh-move 20s ease-in-out infinite'
            }}
          ></div>
          <div className="absolute inset-0 bg-gradient-to-tr from-purple-900/10 via-transparent to-blue-900/10"></div>
        </div>

        {/* Floating Glass Navbar */}
        {!loading && (
          <nav className="fixed top-6 left-1/2 transform -translate-x-1/2 z-50">
            <GlassCard className="px-6 py-3" hover={false}>
              <div className="flex items-center space-x-6">
                <button
                  onClick={() => setCurrentPage('home')}
                  className="text-white text-opacity-80 hover:text-opacity-100 transition-all duration-200 font-light"
                >
                  Home
                </button>
                <div className="w-px h-4 bg-white bg-opacity-20"></div>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center space-x-2 text-white text-opacity-80 hover:text-opacity-100 transition-all duration-200 font-light"
                >
                  <Upload className="w-4 h-4" />
                  <span>Upload</span>
                </button>
              </div>
            </GlassCard>
          </nav>
        )}

        {/* Page Content */}
        <div className="relative z-10">
          {currentPage === 'home' && <HomePage />}
          {currentPage === 'upload' && <UploadPage />}
          {currentPage === 'loading' && <LoadingPage />}
          {currentPage === 'results' && analysis && <ResultsPage />}
        </div>
      </div>
    </>
  );
};

export default ResumeCritic;