import React, { useRef } from 'react';
import { JSADocument } from '../types';
import { Plus, FileText, Search, Download, Upload } from 'lucide-react';
import { DeleteButton } from './DeleteButton';

interface SidebarProps {
  documents: JSADocument[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onCreate: () => void;
  onDelete: (id: string) => void;
  onExport: () => void;
  onImport: (e: React.ChangeEvent<HTMLInputElement>) => void;
  isOpen: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({ 
  documents, 
  selectedId, 
  onSelect, 
  onCreate, 
  onDelete,
  onExport,
  onImport,
  isOpen
}) => {
  const [searchTerm, setSearchTerm] = React.useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredDocs = documents.filter(doc => 
    doc.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    doc.department.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className={`
      fixed inset-y-0 left-0 z-40 w-72 bg-white border-r border-slate-200 transform transition-transform duration-200 ease-in-out no-print flex flex-col
      ${isOpen ? 'translate-x-0' : '-translate-x-full'}
      md:relative md:translate-x-0
    `}>
        <div className="p-4 border-b border-slate-100">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-xl font-bold text-slate-800 tracking-tight flex items-center gap-2">
              <span className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center text-white text-lg">J</span>
              SafeWork JSA
            </h1>
          </div>
          
          <button 
            onClick={onCreate}
            className="w-full flex items-center justify-center gap-2 bg-primary-600 hover:bg-primary-700 text-white py-2.5 px-4 rounded-lg font-medium transition-colors shadow-sm mb-4"
          >
            <Plus size={18} />
            สร้างรายการใหม่
          </button>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input 
              type="text"
              placeholder="ค้นหา..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-1 custom-scrollbar">
          {filteredDocs.length === 0 ? (
            <div className="text-center py-10 text-slate-400 text-sm">
              ไม่พบรายการเอกสาร
            </div>
          ) : (
            filteredDocs.map((doc) => (
              <div 
                key={doc.id}
                className={`
                  group flex items-center justify-between p-3 rounded-lg cursor-pointer transition-all relative
                  ${selectedId === doc.id 
                    ? 'bg-primary-50 text-primary-900 border border-primary-100 shadow-sm' 
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-transparent'
                  }
                `}
                onClick={() => onSelect(doc.id)}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className={`p-2 rounded-md ${selectedId === doc.id ? 'bg-primary-100 text-primary-600' : 'bg-slate-100 text-slate-500'}`}>
                    <FileText size={18} />
                  </div>
                  <div className="truncate pr-8">
                    <div className="font-semibold text-sm truncate">{doc.title || 'Untitled'}</div>
                    <div className="text-xs opacity-70 truncate">{doc.department || 'ไม่ระบุแผนก'}</div>
                  </div>
                </div>
                
                <div className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <DeleteButton
                    onDelete={() => onDelete(doc.id)}
                    className="p-1.5 rounded transition-all hover:bg-red-50 bg-white shadow-sm border border-slate-100"
                  />
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-4 border-t border-slate-100 space-y-2">
           <div className="grid grid-cols-2 gap-2 mb-2">
              <button 
                onClick={onExport}
                className="flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-600 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors"
                title="Export JSON"
              >
                <Download size={14} />
                Backup
              </button>
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-600 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors"
                title="Import JSON"
              >
                <Upload size={14} />
                Restore
              </button>
              <input 
                type="file" 
                ref={fileInputRef}
                onChange={onImport}
                className="hidden"
                accept=".json"
              />
           </div>
          <div className="text-xs text-slate-400 text-center">
            JSA Management System v1.1
          </div>
        </div>
    </div>
  );
};