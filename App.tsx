
import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { JSAEditor } from './components/JSAEditor';
import { JSADocument } from './types';
import { v4 as uuidv4 } from 'uuid';
import { Menu } from 'lucide-react';

const STORAGE_KEY = 'jsa_builder_documents';

function App() {
  const [documents, setDocuments] = useState<JSADocument[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false); // Mobile sidebar toggle

  // Load from local storage on mount
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setDocuments(parsed);
        if (parsed.length > 0) {
          setSelectedId(parsed[0].id);
        }
      } catch (e) {
        console.error("Failed to parse documents", e);
      }
    } else {
      // Create a default example document if empty
      const defaultDoc: JSADocument = {
        id: uuidv4(),
        title: 'ตัวอย่าง: พนักงานทำความสะอาด (Cleaner)',
        department: 'แผนกแม่บ้าน',
        supervisor: '',
        date: new Date().toISOString().split('T')[0],
        updatedAt: Date.now(),
        items: [
            {
                id: uuidv4(),
                step: 'เตรียมอุปกรณ์ทำความสะอาด',
                hazards: '- สารเคมีหกเลอะเทอะ\n- การหยิบจับอุปกรณ์ผิดวิธี',
                controls: '- ตรวจสอบสภาพภาชนะบรรจุสารเคมี\n- สวมถุงมือยาง',
                riskProbability: 2,
                riskSeverity: 1
            }
        ]
      };
      setDocuments([defaultDoc]);
      setSelectedId(defaultDoc.id);
    }
  }, []);

  // Save to local storage whenever documents change
  useEffect(() => {
    if (documents.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(documents));
    }
  }, [documents]);

  const handleCreateDocument = () => {
    const newDoc: JSADocument = {
      id: uuidv4(),
      title: 'งานใหม่ (New Job)',
      department: '',
      supervisor: '',
      date: new Date().toISOString().split('T')[0],
      items: [],
      updatedAt: Date.now()
    };
    setDocuments(prev => [newDoc, ...prev]);
    setSelectedId(newDoc.id);
    setIsSidebarOpen(false); // Close sidebar on mobile after creating
  };

  const handleDeleteDocument = (id: string) => {
    // No confirmation dialog needed, relying on 3s long press
    const newDocs = documents.filter(d => d.id !== id);
    setDocuments(newDocs);
    if (selectedId === id) {
      setSelectedId(newDocs.length > 0 ? newDocs[0].id : null);
    }
  };

  const handleUpdateDocument = (updatedDoc: JSADocument) => {
    setDocuments(prev => prev.map(d => d.id === updatedDoc.id ? updatedDoc : d));
  };

  const handleExport = () => {
    const dataStr = JSON.stringify(documents, null, 2);
    const blob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `jsa_backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
       try {
         const content = event.target?.result as string;
         const parsed = JSON.parse(content);
         
         if (Array.isArray(parsed) && parsed.length > 0 && parsed[0].id && parsed[0].items) {
           if (window.confirm('การนำเข้าข้อมูล (Restore) จะแทนที่ข้อมูลปัจจุบันทั้งหมด คุณแน่ใจหรือไม่?\n(Importing will replace all current data. Continue?)')) {
              setDocuments(parsed);
              setSelectedId(parsed[0].id);
              alert('Import Successful!');
           }
         } else {
           alert('รูปแบบไฟล์ไม่ถูกต้อง (Invalid File Format)');
         }
       } catch (err) {
         console.error(err);
         alert('ไม่สามารถอ่านไฟล์ได้ (Failed to read file)');
       }
       // Reset input
       e.target.value = '';
    };
    reader.readAsText(file);
  };

  const selectedDocument = documents.find(d => d.id === selectedId);

  return (
    <div className="flex h-screen bg-slate-100 overflow-hidden">
      
      {/* Mobile Header for Sidebar Toggle */}
      <div className="md:hidden fixed top-0 left-0 right-0 h-14 bg-white border-b border-slate-200 z-30 flex items-center px-4 no-print">
        <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2 text-slate-600 hover:bg-slate-100 rounded-md">
            <Menu size={24} />
        </button>
        <span className="ml-3 font-semibold text-slate-700 truncate">
            {selectedDocument ? selectedDocument.title : 'SafetyFirst JSA'}
        </span>
      </div>

      {/* Overlay for mobile sidebar */}
      {isSidebarOpen && (
        <div 
            className="fixed inset-0 bg-black/50 z-30 md:hidden"
            onClick={() => setIsSidebarOpen(false)}
        />
      )}

      <Sidebar 
        documents={documents}
        selectedId={selectedId}
        onSelect={(id) => {
            setSelectedId(id);
            setIsSidebarOpen(false);
        }}
        onCreate={handleCreateDocument}
        onDelete={handleDeleteDocument}
        onExport={handleExport}
        onImport={handleImport}
        isOpen={isSidebarOpen}
      />

      <main className="flex-1 flex flex-col min-w-0 pt-14 md:pt-0 relative">
        {selectedDocument ? (
          <JSAEditor 
            document={selectedDocument}
            onUpdate={handleUpdateDocument}
            onBack={() => setIsSidebarOpen(true)}
          />
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400 p-4">
            <div className="bg-white p-8 rounded-2xl shadow-sm text-center max-w-md">
                <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Menu size={32} className="text-slate-400" />
                </div>
                <h2 className="text-xl font-semibold text-slate-700 mb-2">ยังไม่ได้เลือกเอกสาร</h2>
                <p className="mb-6">เลือกรายการจากเมนูด้านซ้าย หรือสร้างเอกสารใหม่</p>
                <div className="space-y-3">
                  <button 
                      onClick={handleCreateDocument}
                      className="w-full bg-primary-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-primary-700 transition-colors"
                  >
                      สร้างรายการใหม่
                  </button>
                  <label className="w-full block">
                    <div className="w-full cursor-pointer bg-white text-slate-600 border border-slate-300 px-6 py-2 rounded-lg font-medium hover:bg-slate-50 transition-colors">
                      Import Backup File
                    </div>
                    <input type="file" onChange={handleImport} className="hidden" accept=".json" />
                  </label>
                </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
