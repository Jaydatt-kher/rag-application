import { useRef, useState, useEffect } from "react";
import * as pdfjsLib from "pdfjs-dist";
import Tesseract from "tesseract.js";
import pdfjsWorker from "pdfjs-dist/build/pdf.worker.mjs?url";
import LanguageSelector from "./LanguageSelector";
import { api } from "../api";

export default function Upload({ setFileInfo, setMessages }) {
  const fileInput = useRef();
  const [isProcessing, setIsProcessing] = useState(false);
  const [status, setStatus] = useState("Drag & Drop PDF here, or click to select");
  const [runOcr, setRunOcr] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [lang, setLang] = useState("hi");

  useEffect(() => {
    pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;
  }, []);

  const handleFile = (file) => {
    if (file && file.type === "application/pdf") {
      setSelectedFile(file);
      setStatus(`Ready to process "${file.name}"`);
    } else {
      setSelectedFile(null);
      setStatus("Please select a valid PDF file.");
    }
  };
  
  const handleDragEvents = (e) => { e.preventDefault(); e.stopPropagation(); };
  const handleDragEnter = (e) => { handleDragEvents(e); setIsDragging(true); };
  const handleDragLeave = (e) => { handleDragEvents(e); setIsDragging(false); };
  const handleDrop = (e) => {
    handleDragEvents(e);
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setIsProcessing(true);
    setStatus("Reading PDF file...");

    try {
      const fileReader = new FileReader();
      fileReader.onload = async function() {
        try {
          const typedarray = new Uint8Array(this.result);
          const pdf = await pdfjsLib.getDocument(typedarray).promise;
          let fullText = "";

          setStatus("Extracting text from PDF...");
          for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const textContent = await page.getTextContent();
            fullText += textContent.items.map(item => item.str).join(" ") + "\n\n";
          }

          if (runOcr) {
            setStatus("OCR mode enabled. This will be slow...");
            fullText = "";
            for (let i = 1; i <= pdf.numPages; i++) {
              const page = await pdf.getPage(i);
              const viewport = page.getViewport({ scale: 1.5 });
              const canvas = document.createElement("canvas");
              canvas.width = viewport.width;
              canvas.height = viewport.height;
              const context = canvas.getContext("2d");
              
              await page.render({ canvasContext: context, viewport: viewport }).promise;
              
              const imageData = canvas.toDataURL("image/png");
              const result = await Tesseract.recognize(imageData, 'eng', {
                logger: m => setStatus(`OCR Progress: ${m.status} (${(m.progress * 100).toFixed(0)}%)`)
              });
              fullText += result.data.text + "\n\n";
            }
          }
          
          if (!fullText.trim()) {
              setStatus("Error: Could not extract text. If it's a scanned PDF, try again with OCR mode.");
              setIsProcessing(false);
              return;
          }

          setStatus("Sending extracted text to server...");
          const res = await api.post("/process_text", {
            text: fullText,
            filename: selectedFile.name
          });

          setFileInfo({ id: res.data.file_id, name: res.data.filename, lang: lang });
          setMessages([
            { sender: "system", text: `Ready to answer questions about "${res.data.filename}".` }
          ]);

        } catch (innerError) {
          console.error(innerError);
          setStatus(`Error: ${innerError.message}`);
        }
      };
      fileReader.readAsArrayBuffer(selectedFile);
    } catch (outerError) {
      console.error(outerError);
      setStatus("Error: Could not read the file.");
      setIsProcessing(false);
    }
  };

  return (
    <div className="upload-view">
      <input 
        type="file" 
        ref={fileInput} 
        accept=".pdf" 
        style={{ display: 'none' }} 
        onChange={(e) => handleFile(e.target.files[0])}
      />
      <div 
        className={`drop-zone ${isDragging ? 'dragging' : ''}`}
        onClick={() => fileInput.current.click()}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragEvents}
        onDrop={handleDrop}
      >
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 16.5V9.75m0 0l3 3m-3-3l-3 3M6.75 19.5a4.5 4.5 0 01-1.41-8.775 5.25 5.25 0 0110.233-2.33 3 3 0 013.758 3.848A3.752 3.752 0 0118 19.5H6.75z" />
        </svg>
        <p>{status}</p>
      </div>
      
      <div className="upload-options">
        <LanguageSelector lang={lang} setLang={setLang} />
        <div className="ocr-toggle">
          <input 
            type="checkbox" 
            id="ocr-checkbox"
            checked={runOcr}
            onChange={(e) => setRunOcr(e.target.checked)}
            disabled={isProcessing}
          />
          <label htmlFor="ocr-checkbox">PDF is a scan/image (Use OCR Mode)</label>
        </div>
        <button className="upload-button" onClick={handleUpload} disabled={isProcessing || !selectedFile}>
          {isProcessing ? "Processing..." : "Start Chat"}
        </button>
      </div>
    </div>
  );
}
