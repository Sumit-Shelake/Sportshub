import React, { useState } from 'react';
import { FileDown, CheckCircle2, Loader2 } from 'lucide-react';
import { apiClient } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export const ResumePdfButton: React.FC = () => {
  const { user } = useAuth();
  const [isGenerating, setIsGenerating] = useState(false);

  const handleDownloadPdf = async () => {
    setIsGenerating(true);
    try {
      const response = await apiClient.get('/privacy/resume/pdf', {
        responseType: 'blob',
      });

      // Create blob download link in browser
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute(
        'download',
        `SportsHub_Resume_${user?.name?.replace(/\s+/g, '_') || 'Athlete'}.pdf`
      );
      document.body.appendChild(link);
      link.click();
      link.parentNode?.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to generate PDF resume:', err);
      alert('Failed to generate PDF resume. Please ensure you have an active internet connection.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <button
      onClick={handleDownloadPdf}
      disabled={isGenerating}
      className="bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-dark-950 font-extrabold px-5 py-3 rounded-2xl flex items-center space-x-2 text-sm transition-all shadow-lg shadow-emerald-500/20 active:scale-95"
    >
      {isGenerating ? (
        <>
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Generating PDF...</span>
        </>
      ) : (
        <>
          <FileDown className="w-4 h-4" />
          <span>1-Click PDF Resume</span>
        </>
      )}
    </button>
  );
};