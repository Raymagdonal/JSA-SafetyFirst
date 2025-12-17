import React, { useState, useEffect, useCallback } from 'react';
import { JSADocument, JSAItem } from '../types';
import { Button } from './Button';
import { Plus, Printer, Wand2, Loader2, Save, ArrowLeft, Pencil, X, Check } from 'lucide-react';
import { generateJSAContent } from '../services/geminiService';
import { DeleteButton } from './DeleteButton';
import { v4 as uuidv4 } from 'uuid';

interface JSAEditorProps {
  document: JSADocument;
  onUpdate: (doc: JSADocument) => void;
  onBack: () => void;
}

const getRiskLevel = (prob: number, sev: number) => {
    const score = prob * sev;
    if (score >= 9) return { label: 'สูงมาก', color: 'bg-red-600 text-white', code: 'VH' };
    if (score >= 6) return { label: 'สูง', color: 'bg-orange-500 text-white', code: 'H' };
    if (score >= 3) return { label: 'ปานกลาง', color: 'bg-yellow-400 text-black', code: 'M' }; // 3 and 4
    if (score >= 2) return { label: 'ต่ำ', color: 'bg-green-300 text-black', code: 'L' };
    return { label: 'ต่ำมาก', color: 'bg-green-100 text-green-800', code: 'VL' };
};

export const JSAEditor: React.FC<JSAEditorProps> = ({ document, onUpdate, onBack }) => {
  const [localDoc, setLocalDoc] = useState<JSADocument>(document);
  const [isGenerating, setIsGenerating] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving'>('saved');
  const [editingItem, setEditingItem] = useState<JSAItem | null>(null);

  // Debounce save effect
  useEffect(() => {
    setLocalDoc(document);
  }, [document.id]); // Only reset if ID changes (different document selected)

  useEffect(() => {
    const timer = setTimeout(() => {
        if (JSON.stringify(localDoc) !== JSON.stringify(document)) {
            setSaveStatus('saving');
            onUpdate(localDoc);
            setTimeout(() => setSaveStatus('saved'), 800);
        }
    }, 1000); // Auto-save after 1 second of inactivity

    return () => clearTimeout(timer);
  }, [localDoc, document, onUpdate]);


  const handleChange = (field: keyof JSADocument, value: string) => {
    setLocalDoc(prev => ({ ...prev, [field]: value, updatedAt: Date.now() }));
  };

  const handleItemChange = (itemId: string, field: keyof JSAItem, value: string | number) => {
    setLocalDoc(prev => ({
      ...prev,
      items: prev.items.map(item => 
        item.id === itemId ? { ...item, [field]: value } : item
      ),
      updatedAt: Date.now()
    }));
  };

  const addItem = () => {
    setLocalDoc(prev => ({
      ...prev,
      items: [...prev.items, { id: uuidv4(), step: '', hazards: '', controls: '', riskProbability: 1, riskSeverity: 1 }]
    }));
  };

  const removeItem = (id: string) => {
    setLocalDoc(prev => ({
      ...prev,
      items: prev.items.filter(item => item.id !== id)
    }));
  };

  const handleSaveEditItem = (updatedItem: JSAItem) => {
     setLocalDoc(prev => ({
      ...prev,
      items: prev.items.map(item => item.id === updatedItem.id ? updatedItem : item),
      updatedAt: Date.now()
    }));
    setEditingItem(null);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleAIGenerate = async () => {
    if (!localDoc.title) {
        alert('กรุณาระบุชื่อตำแหน่งงานก่อนใช้ AI (Please enter a job title first)');
        return;
    }

    if (!process.env.API_KEY) {
        alert('API Key Not Found. AI features are disabled.');
        return;
    }

    setIsGenerating(true);
    try {
        const result = await generateJSAContent(localDoc.title);
        if (result && result.items) {
            const newItems = result.items.map(item => ({
                id: uuidv4(),
                step: item.step,
                hazards: item.hazards,
                controls: item.controls,
                riskProbability: item.riskProbability || 1,
                riskSeverity: item.riskSeverity || 1
            }));
            
            // Append or replace? Let's append to avoid deleting user work, but if empty, it just fills.
            setLocalDoc(prev => ({
                ...prev,
                items: [...prev.items, ...newItems]
            }));
        }
    } catch (error) {
        alert('เกิดข้อผิดพลาดในการสร้างเนื้อหา (Error generating content)');
    } finally {
        setIsGenerating(false);
    }
  };

  return (
    <div className="flex-1 h-full overflow-y-auto bg-slate-50/50">
      <div className="max-w-5xl mx-auto p-4 md:p-8 min-h-screen bg-white shadow-sm print:shadow-none print:p-0 print:w-full print:max-w-none">
        
        {/* Header Actions */}
        <div className="flex items-center justify-between mb-8 no-print">
            <div className="flex items-center gap-2 md:hidden">
                <Button variant="ghost" size="sm" onClick={onBack} className="-ml-2">
                    <ArrowLeft size={20} />
                </Button>
            </div>
            
            <div className="flex items-center gap-2 text-sm text-slate-500">
                {saveStatus === 'saving' ? (
                    <span className="flex items-center gap-1 text-primary-600">
                        <Loader2 className="animate-spin" size={14} /> กำลังบันทึก...
                    </span>
                ) : (
                    <span className="flex items-center gap-1 text-emerald-600">
                        <Save size={14} /> บันทึกแล้ว
                    </span>
                )}
            </div>

            <div className="flex gap-2">
                <Button 
                    variant="secondary" 
                    onClick={handleAIGenerate}
                    disabled={isGenerating || !localDoc.title}
                    title="Generate with AI"
                    className="hidden md:flex"
                >
                    {isGenerating ? <Loader2 className="animate-spin" size={18} /> : <Wand2 size={18} className="text-purple-600" />}
                    <span className="ml-2 bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent font-bold">AI Helper</span>
                </Button>
                <Button variant="secondary" onClick={handlePrint} icon={<Printer size={18} />}>
                    พิมพ์ / PDF
                </Button>
            </div>
        </div>

        {/* AI Mobile Button */}
        <div className="md:hidden mb-6 no-print">
             <Button 
                variant="secondary" 
                onClick={handleAIGenerate}
                disabled={isGenerating || !localDoc.title}
                className="w-full"
            >
                {isGenerating ? <Loader2 className="animate-spin" size={18} /> : <Wand2 size={18} className="text-purple-600" />}
                <span className="ml-2">ใช้ AI ช่วยเขียน (Auto-Fill)</span>
            </Button>
        </div>

        {/* Document Header Form */}
        <div className="mb-8 border-b border-slate-200 pb-8 space-y-4">
            <div className="text-center mb-6 hidden print:block">
                <h1 className="text-2xl font-bold">แบบวิเคราะห์งานเพื่อความปลอดภัย (Job Safety Analysis: JSA)</h1>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">ตำแหน่งงาน / กิจกรรม (Job Position)</label>
                    <input 
                        type="text" 
                        value={localDoc.title}
                        onChange={(e) => handleChange('title', e.target.value)}
                        placeholder="เช่น พนักงานทำความสะอาด, ช่างเชื่อม..."
                        className="w-full text-lg font-semibold px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white print:border-none print:px-0"
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">แผนก / พื้นที่ (Department/Area)</label>
                    <input 
                        type="text" 
                        value={localDoc.department}
                        onChange={(e) => handleChange('department', e.target.value)}
                        placeholder="ระบุแผนก..."
                        className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white print:border-none print:px-0"
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">ผู้จัดทำ / หัวหน้างาน (Prepared By)</label>
                    <input 
                        type="text" 
                        value={localDoc.supervisor}
                        onChange={(e) => handleChange('supervisor', e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white print:border-none print:px-0"
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">วันที่ (Date)</label>
                    <input 
                        type="date" 
                        value={localDoc.date}
                        onChange={(e) => handleChange('date', e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white print:border-none print:px-0"
                    />
                </div>
            </div>
        </div>

        {/* The Table */}
        <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] border-collapse text-sm print:text-xs">
                <thead>
                    <tr className="bg-slate-100 print:bg-slate-200">
                        <th rowSpan={2} className="border border-slate-300 p-3 text-left w-[15%] font-bold text-slate-700">ขั้นตอน (Job Steps)</th>
                        <th rowSpan={2} className="border border-slate-300 p-3 text-left w-[25%] font-bold text-slate-700">อันตราย (Hazards)</th>
                        <th rowSpan={2} className="border border-slate-300 p-3 text-left w-[25%] font-bold text-slate-700">มาตรการป้องกัน (Controls)</th>
                        <th colSpan={4} className="border border-slate-300 p-2 text-center font-bold text-slate-700 bg-slate-200 print:bg-slate-300">การประเมินความเสี่ยง (Risk Assessment)</th>
                        <th rowSpan={2} className="border border-slate-300 p-2 w-[5%] no-print"></th>
                    </tr>
                    <tr className="bg-slate-50 print:bg-slate-100">
                        <th className="border border-slate-300 p-2 text-center w-[6%] text-xs font-semibold">โอกาส<br/>(Prob)</th>
                        <th className="border border-slate-300 p-2 text-center w-[6%] text-xs font-semibold">รุนแรง<br/>(Sev)</th>
                        <th className="border border-slate-300 p-2 text-center w-[8%] text-xs font-semibold bg-blue-50/50 print:bg-transparent">ผลคูณ<br/>(Score)</th>
                        <th className="border border-slate-300 p-2 text-center w-[10%] text-xs font-semibold">ระดับ<br/>(Level)</th>
                    </tr>
                </thead>
                <tbody>
                    {localDoc.items.map((item) => {
                        const prob = item.riskProbability || 1;
                        const sev = item.riskSeverity || 1;
                        const score = prob * sev;
                        const risk = getRiskLevel(prob, sev);
                        
                        return (
                            <tr key={item.id} className="group hover:bg-slate-50 transition-colors">
                                <td className="border border-slate-300 p-2 align-top">
                                    <textarea 
                                        value={item.step}
                                        onChange={(e) => handleItemChange(item.id, 'step', e.target.value)}
                                        placeholder="ระบุขั้นตอน..."
                                        className="w-full min-h-[80px] bg-transparent resize-none focus:outline-none p-1 placeholder:text-slate-300"
                                        rows={4}
                                    />
                                </td>
                                <td className="border border-slate-300 p-2 align-top">
                                    <textarea 
                                        value={item.hazards}
                                        onChange={(e) => handleItemChange(item.id, 'hazards', e.target.value)}
                                        placeholder="- ระบุอันตราย..."
                                        className="w-full min-h-[80px] bg-transparent resize-none focus:outline-none p-1 placeholder:text-slate-300 whitespace-pre-wrap"
                                        rows={4}
                                    />
                                </td>
                                <td className="border border-slate-300 p-2 align-top">
                                    <textarea 
                                        value={item.controls}
                                        onChange={(e) => handleItemChange(item.id, 'controls', e.target.value)}
                                        placeholder="- ระบุมาตรการ..."
                                        className="w-full min-h-[80px] bg-transparent resize-none focus:outline-none p-1 placeholder:text-slate-300 whitespace-pre-wrap"
                                        rows={4}
                                    />
                                </td>
                                {/* Risk Probability */}
                                <td className="border border-slate-300 p-1 align-top text-center">
                                    <select 
                                        value={prob}
                                        onChange={(e) => handleItemChange(item.id, 'riskProbability', parseInt(e.target.value))}
                                        className="w-full bg-transparent p-1 text-center outline-none cursor-pointer appearance-none print:appearance-none font-medium mt-2"
                                    >
                                        <option value={1}>1</option>
                                        <option value={2}>2</option>
                                        <option value={3}>3</option>
                                    </select>
                                </td>
                                {/* Risk Severity */}
                                <td className="border border-slate-300 p-1 align-top text-center">
                                    <select 
                                        value={sev}
                                        onChange={(e) => handleItemChange(item.id, 'riskSeverity', parseInt(e.target.value))}
                                        className="w-full bg-transparent p-1 text-center outline-none cursor-pointer appearance-none print:appearance-none font-medium mt-2"
                                    >
                                        <option value={1}>1</option>
                                        <option value={2}>2</option>
                                        <option value={3}>3</option>
                                    </select>
                                </td>
                                {/* Score */}
                                <td className="border border-slate-300 p-1 align-middle text-center bg-blue-50/30 print:bg-transparent">
                                    <div className="font-bold text-lg text-slate-700">
                                        {score}
                                    </div>
                                </td>
                                {/* Calculated Risk Level */}
                                <td className={`border border-slate-300 p-1 align-middle text-center font-bold text-xs ${risk.color} print:text-black print:bg-transparent print:border-slate-400`}>
                                    {risk.label}
                                </td>
                                <td className="border border-slate-300 p-2 align-middle text-center no-print bg-white group-hover:bg-slate-50">
                                    <div className="flex flex-col md:flex-row items-center justify-center gap-1">
                                        <button 
                                            onClick={() => setEditingItem(item)}
                                            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                                            title="แก้ไข (Edit)"
                                        >
                                            <Pencil size={16} />
                                        </button>
                                        <DeleteButton 
                                            onDelete={() => removeItem(item.id)}
                                            className="p-1.5 rounded hover:bg-red-50"
                                        />
                                    </div>
                                </td>
                            </tr>
                        );
                    })}
                    
                    {localDoc.items.length === 0 && (
                        <tr>
                            <td colSpan={8} className="p-8 text-center text-slate-400 border border-slate-300 border-dashed">
                                ยังไม่มีข้อมูล กดปุ่ม "เพิ่มขั้นตอน" หรือใช้ AI เพื่อเริ่มเขียน
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>

        <div className="mt-4 no-print">
            <Button onClick={addItem} icon={<Plus size={18} />} variant="secondary" className="w-full border-dashed border-2 hover:border-primary-500 hover:text-primary-600">
                เพิ่มขั้นตอนการทำงาน (Add Step)
            </Button>
        </div>

        {/* Reference Tables */}
        <div className="mt-8 border-t border-slate-200 pt-6 break-inside-avoid">
            <h3 className="font-bold text-lg mb-4 text-center">เกณฑ์การประเมินความเสี่ยง (Risk Assessment Criteria)</h3>
            
            <div className="space-y-6 text-xs print:text-[10px]">
                
                {/* Tables 1 & 2 Combined into One Table */}
                <div>
                    <h4 className="font-semibold mb-2">ตารางที่ 1 เกณฑ์โอกาส (Probability) และความรุนแรง (Severity)</h4>
                    <table className="w-full border-collapse border border-slate-300">
                        <thead>
                            <tr className="bg-slate-100">
                                <th className="border border-slate-300 p-2 w-[15%]">ระดับ (Level)</th>
                                <th className="border border-slate-300 p-2 w-[42%]">โอกาส (Probability)</th>
                                <th className="border border-slate-300 p-2 w-[43%]">ความรุนแรง (Severity)</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td className="border border-slate-300 p-2 text-center font-bold">1 (น้อย)</td>
                                <td className="border border-slate-300 p-2">เกิดยาก ไม่คาดว่าจะเกิดขึ้น เกิดเฉพาะกรณีอุปกรณ์บกพร่อง มีการควบคุมดี</td>
                                <td className="border border-slate-300 p-2">บาดเจ็บ/เจ็บป่วยเล็กน้อย ปฐมพยาบาลเบื้องต้น ทรัพย์สินเสียหายเล็กน้อย</td>
                            </tr>
                            <tr>
                                <td className="border border-slate-300 p-2 text-center font-bold">2 (ปานกลาง)</td>
                                <td className="border border-slate-300 p-2">เกิดขึ้นเป็นครั้งคราว เป็นไปได้ที่จะเกิดขึ้น เหตุการณ์ทั่วไป มีการควบคุมแต่ไม่ต่อเนื่อง</td>
                                <td className="border border-slate-300 p-2">บาดเจ็บ/เจ็บป่วยต้องหยุดงาน รับการรักษาทางการแพทย์ ทรัพย์สินเสียหายปานกลาง</td>
                            </tr>
                            <tr>
                                <td className="border border-slate-300 p-2 text-center font-bold">3 (มาก)</td>
                                <td className="border border-slate-300 p-2">เกิดขึ้นได้ง่าย เกิดบ่อยครั้ง ต่อเนื่อง ไม่มีวิธีการปฏิบัติงานที่ปลอดภัย</td>
                                <td className="border border-slate-300 p-2">บาดเจ็บรุนแรง/พิการ/เสียชีวิต ทรัพย์สินเสียหายรุนแรงมาก</td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                {/* Table 3: Matrix (Matching Image) */}
                <div>
                    <h4 className="font-semibold mb-2">ตารางที่ 2 ผลคะแนนความเป็นอันตราย (Risk Matrix)</h4>
                    <div className="border border-slate-300 overflow-hidden rounded-sm">
                        {/* Header Row */}
                        <div className="grid grid-cols-4 text-center border-b border-slate-300 bg-slate-100">
                            <div className="p-2 border-r border-slate-300 flex items-center justify-center font-bold text-slate-700 leading-tight">
                                ความรุนแรง<br/><span className="text-[10px] font-normal">/</span><br/>โอกาส
                            </div>
                            <div className="p-2 border-r border-slate-300 flex items-center justify-center font-bold text-slate-700">มาก (3)</div>
                            <div className="p-2 border-r border-slate-300 flex items-center justify-center font-bold text-slate-700">ปานกลาง (2)</div>
                            <div className="p-2 flex items-center justify-center font-bold text-slate-700">น้อย (1)</div>
                        </div>

                        {/* Row: Much (3) */}
                        <div className="grid grid-cols-4 text-center border-b border-slate-300">
                            <div className="p-2 border-r border-slate-300 bg-slate-100 font-bold flex items-center justify-center text-slate-700">มาก (3)</div>
                            <div className="p-2 border-r border-slate-300 bg-red-100 flex flex-col items-center justify-center">
                                <span className="font-bold text-lg">9</span>
                                <span className="text-[10px] text-red-800">ระดับสูงมาก</span>
                            </div>
                            <div className="p-2 border-r border-slate-300 bg-orange-100 flex flex-col items-center justify-center">
                                <span className="font-bold text-lg">6</span>
                                <span className="text-[10px] text-orange-800">ระดับสูง</span>
                            </div>
                            <div className="p-2 bg-yellow-100 flex flex-col items-center justify-center">
                                <span className="font-bold text-lg">3</span>
                                <span className="text-[10px] text-yellow-800">ระดับปานกลาง</span>
                            </div>
                        </div>

                        {/* Row: Medium (2) */}
                        <div className="grid grid-cols-4 text-center border-b border-slate-300">
                            <div className="p-2 border-r border-slate-300 bg-slate-100 font-bold flex items-center justify-center text-slate-700">ปานกลาง (2)</div>
                            <div className="p-2 border-r border-slate-300 bg-orange-100 flex flex-col items-center justify-center">
                                <span className="font-bold text-lg">6</span>
                                <span className="text-[10px] text-orange-800">ระดับสูง</span>
                            </div>
                            <div className="p-2 border-r border-slate-300 bg-yellow-100 flex flex-col items-center justify-center">
                                <span className="font-bold text-lg">4</span>
                                <span className="text-[10px] text-yellow-800">ระดับปานกลาง</span>
                            </div>
                            <div className="p-2 bg-green-100 flex flex-col items-center justify-center">
                                <span className="font-bold text-lg">2</span>
                                <span className="text-[10px] text-green-800">ระดับต่ำ</span>
                            </div>
                        </div>

                        {/* Row: Low (1) */}
                        <div className="grid grid-cols-4 text-center">
                            <div className="p-2 border-r border-slate-300 bg-slate-100 font-bold flex items-center justify-center text-slate-700">น้อย (1)</div>
                            <div className="p-2 border-r border-slate-300 bg-yellow-100 flex flex-col items-center justify-center">
                                <span className="font-bold text-lg">3</span>
                                <span className="text-[10px] text-yellow-800">ระดับปานกลาง</span>
                            </div>
                            <div className="p-2 border-r border-slate-300 bg-green-100 flex flex-col items-center justify-center">
                                <span className="font-bold text-lg">2</span>
                                <span className="text-[10px] text-green-800">ระดับต่ำ</span>
                            </div>
                            <div className="p-2 bg-green-100 flex flex-col items-center justify-center">
                                <span className="font-bold text-lg">1</span>
                                <span className="text-[10px] text-green-800">ระดับต่ำมาก</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Table 4: Levels */}
                <div>
                     <h4 className="font-semibold mb-2">ตารางที่ 3 ระดับอันตราย (Risk Level Definitions)</h4>
                     <table className="w-full border-collapse border border-slate-300">
                        <thead>
                            <tr className="bg-slate-100">
                                <th className="border border-slate-300 p-1 w-[15%]">คะแนน</th>
                                <th className="border border-slate-300 p-1 w-[25%]">ระดับ</th>
                                <th className="border border-slate-300 p-1">ความหมาย / การดำเนินการ</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr className="bg-red-50">
                                <td className="border border-slate-300 p-1 text-center font-bold">9</td>
                                <td className="border border-slate-300 p-1 text-center font-bold text-red-700">สูงมาก</td>
                                <td className="border border-slate-300 p-1">หยุดงานทันที ปรับปรุงแก้ไขด่วนที่สุด</td>
                            </tr>
                            <tr className="bg-orange-50">
                                <td className="border border-slate-300 p-1 text-center font-bold">6</td>
                                <td className="border border-slate-300 p-1 text-center font-bold text-orange-600">สูง</td>
                                <td className="border border-slate-300 p-1">แก้ไขโดยด่วน กำหนดมาตรการควบคุมเข้มงวด</td>
                            </tr>
                            <tr className="bg-yellow-50">
                                <td className="border border-slate-300 p-1 text-center font-bold">3 - 4</td>
                                <td className="border border-slate-300 p-1 text-center font-bold text-yellow-600">ปานกลาง</td>
                                <td className="border border-slate-300 p-1">ปรับปรุงให้ดีขึ้น เฝ้าระวังตามกำหนด</td>
                            </tr>
                            <tr className="bg-green-50">
                                <td className="border border-slate-300 p-1 text-center font-bold">1 - 2</td>
                                <td className="border border-slate-300 p-1 text-center font-bold text-green-700">ต่ำ / ต่ำมาก</td>
                                <td className="border border-slate-300 p-1">ยอมรับความเสี่ยงได้ ปฏิบัติตามกฎความปลอดภัย</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>

        {/* Signature Area for Print */}
        <div className="mt-12 hidden print:block">
            <div className="grid grid-cols-3 gap-8 text-center pt-8">
                <div>
                    <div className="border-b border-black mb-2 h-8"></div>
                    <p className="text-xs">ผู้จัดทำ (Prepared By)</p>
                </div>
                <div>
                    <div className="border-b border-black mb-2 h-8"></div>
                    <p className="text-xs">ผู้ตรวจสอบ (Reviewed By)</p>
                </div>
                <div>
                    <div className="border-b border-black mb-2 h-8"></div>
                    <p className="text-xs">ผู้อนุมัติ (Approved By)</p>
                </div>
            </div>
        </div>
      </div>
      
       {/* Edit Modal */}
       {editingItem && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm no-print">
                <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto flex flex-col animate-in fade-in zoom-in duration-200">
                    <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-slate-50 sticky top-0 z-10">
                        <h3 className="font-bold text-lg text-slate-800 flex items-center gap-2">
                            <Pencil size={20} className="text-primary-600" />
                            แก้ไขขั้นตอน (Edit Step)
                        </h3>
                        <button onClick={() => setEditingItem(null)} className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-500">
                            <X size={20} />
                        </button>
                    </div>
                    
                    <div className="p-6 space-y-6 flex-1">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-2">ขั้นตอนการทำงาน (Job Step)</label>
                            <textarea 
                                value={editingItem.step}
                                onChange={(e) => setEditingItem({...editingItem, step: e.target.value})}
                                className="w-full px-4 py-3 bg-white text-slate-900 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent min-h-[100px]"
                                placeholder="ระบุขั้นตอนการทำงาน..."
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-2 text-red-600">อันตราย (Hazards)</label>
                                <textarea 
                                    value={editingItem.hazards}
                                    onChange={(e) => setEditingItem({...editingItem, hazards: e.target.value})}
                                    className="w-full px-4 py-3 bg-white text-slate-900 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent min-h-[150px]"
                                    placeholder="- ระบุอันตรายที่อาจเกิดขึ้น..."
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-2 text-green-600">มาตรการป้องกัน (Controls)</label>
                                <textarea 
                                    value={editingItem.controls}
                                    onChange={(e) => setEditingItem({...editingItem, controls: e.target.value})}
                                    className="w-full px-4 py-3 bg-white text-slate-900 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent min-h-[150px]"
                                    placeholder="- ระบุวิธีป้องกันและแก้ไข..."
                                />
                            </div>
                        </div>

                        <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                            <h4 className="font-semibold text-slate-800 mb-4">ประเมินความเสี่ยง (Risk Assessment)</h4>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 items-center">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">โอกาส (Prob)</label>
                                    <select 
                                        value={editingItem.riskProbability}
                                        onChange={(e) => setEditingItem({...editingItem, riskProbability: parseInt(e.target.value)})}
                                        className="w-full p-2 bg-white text-slate-900 border border-slate-300 rounded-md font-medium"
                                    >
                                        <option value={1}>1 - น้อย</option>
                                        <option value={2}>2 - ปานกลาง</option>
                                        <option value={3}>3 - มาก</option>
                                    </select>
                                </div>
                                <div className="text-center text-slate-400 font-bold hidden md:block">×</div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">ความรุนแรง (Sev)</label>
                                    <select 
                                        value={editingItem.riskSeverity}
                                        onChange={(e) => setEditingItem({...editingItem, riskSeverity: parseInt(e.target.value)})}
                                        className="w-full p-2 bg-white text-slate-900 border border-slate-300 rounded-md font-medium"
                                    >
                                        <option value={1}>1 - น้อย</option>
                                        <option value={2}>2 - ปานกลาง</option>
                                        <option value={3}>3 - มาก</option>
                                    </select>
                                </div>
                                <div className="md:col-span-1 pl-4 border-l border-slate-200">
                                    <div className="text-xs text-slate-500 mb-1">ผลลัพธ์ (Risk Level)</div>
                                    <div className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${getRiskLevel(editingItem.riskProbability, editingItem.riskSeverity).color}`}>
                                        {getRiskLevel(editingItem.riskProbability, editingItem.riskSeverity).label} ({editingItem.riskProbability * editingItem.riskSeverity})
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3 sticky bottom-0 z-10">
                        <Button variant="secondary" onClick={() => setEditingItem(null)}>ยกเลิก</Button>
                        <Button onClick={() => handleSaveEditItem(editingItem)} icon={<Check size={18} />}>บันทึกข้อมูล</Button>
                    </div>
                </div>
            </div>
       )}
    </div>
  );
};