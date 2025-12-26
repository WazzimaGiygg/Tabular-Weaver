"use client";

import { useState, useEffect, useRef, useMemo } from 'react';
import type { ChangeEvent } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardContent, CardFooter, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { handleEncrypt } from '@/lib/actions';
import type { Tab, Item } from '@/lib/types';
import { Plus, Trash2, Save, Upload, Lock, Unlock, Printer, X } from 'lucide-react';
import CryptoJS from 'crypto-js';
import { v4 as uuidv4 } from 'uuid';

export default function Home() {
  const [tabs, setTabs] = useState<Tab[]>([]);
  const [activeTabId, setActiveTabId] = useState<string | null>(null);
  const [newItemTitle, setNewItemTitle] = useState('');
  const [newItemContent, setNewItemContent] = useState('');
  const [password, setPassword] = useState('');
  const [isMounted, setIsMounted] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const encryptedFileInputRef = useRef<HTMLInputElement>(null);

  const { toast } = useToast();

  useEffect(() => {
    setIsMounted(true);
    const savedTabs = localStorage.getItem('tabularWeaverTabs');
    if (savedTabs) {
      try {
        const parsedTabs = JSON.parse(savedTabs);
        setTabs(parsedTabs);
        if (parsedTabs.length > 0) {
          setActiveTabId(parsedTabs[0].id);
        }
      } catch (e) {
        addTab();
      }
    } else {
      addTab();
    }
  }, []);

  useEffect(() => {
    if (isMounted) {
      localStorage.setItem('tabularWeaverTabs', JSON.stringify(tabs));
    }
  }, [tabs, isMounted]);

  const addTab = () => {
    const newId = uuidv4();
    const newTab: Tab = { id: newId, title: `Aba Nova`, description: '', items: [] };
    setTabs([...tabs, newTab]);
    setActiveTabId(newId);
  };

  const removeTab = (tabId: string) => {
    const tabIndex = tabs.findIndex(t => t.id === tabId);
    const newTabs = tabs.filter(t => t.id !== tabId);
    setTabs(newTabs);

    if (activeTabId === tabId) {
      if (newTabs.length === 0) {
        setActiveTabId(null);
      } else {
        const newActiveIndex = Math.max(0, tabIndex - 1);
        setActiveTabId(newTabs[newActiveIndex].id);
      }
    }
  };

  const updateTabInfo = (field: 'title' | 'description', value: string) => {
    setTabs(tabs.map(tab => tab.id === activeTabId ? { ...tab, [field]: value } : tab));
  };

  const addNewItem = () => {
    if (!newItemTitle.trim() && !newItemContent.trim()) {
      toast({ variant: 'destructive', title: 'Erro', description: 'O item precisa de um título ou conteúdo.' });
      return;
    }
    const newItem: Item = { id: uuidv4(), title: newItemTitle, content: newItemContent };
    setTabs(tabs.map(tab => tab.id === activeTabId ? { ...tab, items: [...tab.items, newItem] } : tab));
    setNewItemTitle('');
    setNewItemContent('');
  };

  const updateItem = (itemId: string, field: 'title' | 'content', value: string) => {
    setTabs(tabs.map(tab =>
      tab.id === activeTabId
        ? { ...tab, items: tab.items.map(item => item.id === itemId ? { ...item, [field]: value } : item) }
        : tab
    ));
  };

  const removeItem = (itemId: string) => {
    setTabs(tabs.map(tab =>
      tab.id === activeTabId
        ? { ...tab, items: tab.items.filter(item => item.id !== itemId) }
        : tab
    ));
  };

  const activeTab = useMemo(() => tabs.find(tab => tab.id === activeTabId), [tabs, activeTabId]);

  const handleSave = () => {
    const data = { tabs, activeTabId };
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'prontuario.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast({ title: 'Salvo!', description: 'Seu prontuário foi salvo como prontuario.json' });
  };
  
  const handleLoad = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const result = e.target?.result as string;
        const data = JSON.parse(result);
        if (data.tabs && data.activeTabId) {
            setTabs(data.tabs);
            setActiveTabId(data.activeTabId);
            toast({ title: 'Carregado!', description: 'Prontuário carregado com sucesso.' });
        } else {
            throw new Error('Formato de arquivo inválido.');
        }
      } catch (error) {
        toast({ variant: 'destructive', title: 'Erro ao carregar', description: 'Arquivo JSON inválido ou corrompido.' });
      }
    };
    reader.readAsText(file);
    if(fileInputRef.current) fileInputRef.current.value = '';
  };

  const runEncryptedSave = async () => {
    if (!password) {
      toast({ variant: 'destructive', title: 'Erro', description: 'É necessária uma senha para criptografar.' });
      return;
    }
    const data = { tabs, activeTabId };
    const result = await handleEncrypt({ jsonData: JSON.stringify(data), password });
    if (result.success && result.data) {
        const { encryptedData, encryptionLevel } = result.data;
        const blob = new Blob([encryptedData], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'prontuario.encrypted.txt';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        toast({ title: 'Salvo com Criptografia!', description: `Nível de criptografia usado: ${encryptionLevel}` });
    } else {
        toast({ variant: 'destructive', title: 'Erro de Criptografia', description: result.error });
    }
  };

  const handleEncryptedLoad = (event: ChangeEvent<HTMLInputElement>) => {
    if (!password) {
      toast({ variant: 'destructive', title: 'Erro', description: 'É necessária uma senha para descriptografar.' });
      if(encryptedFileInputRef.current) encryptedFileInputRef.current.value = '';
      return;
    }
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const encrypted = e.target?.result as string;
        const bytes = CryptoJS.AES.decrypt(encrypted, password);
        const json = bytes.toString(CryptoJS.enc.Utf8);
        if (!json) throw new Error('Decryption failed');
        const data = JSON.parse(json);
        if (data.tabs && data.activeTabId) {
            setTabs(data.tabs);
            setActiveTabId(data.activeTabId);
            toast({ title: 'Carregado!', description: 'Prontuário criptografado carregado com sucesso.' });
        } else {
            throw new Error('Formato de arquivo inválido.');
        }
      } catch (error) {
        toast({ variant: 'destructive', title: 'Erro ao carregar', description: 'Senha incorreta ou arquivo corrompido.' });
      }
    };
    reader.readAsText(file);
    if(encryptedFileInputRef.current) encryptedFileInputRef.current.value = '';
  };

  const getPrintContent = (tabsToPrint: Tab[]) => {
    return tabsToPrint.map(tab => `
      <div class="page-break" style="padding: 20px;">
        <h2 style="font-family: 'PT Sans', sans-serif; color: #333;">${tab.title || ''}</h2>
        <p style="font-family: 'PT Sans', sans-serif; color: #555;">${tab.description || ''}</p>
        <hr />
        ${tab.items.map(item => `
          <div style="margin-top: 15px;">
            <h3 style="font-family: 'PT Sans', sans-serif; color: #444; margin-bottom: 5px;">${item.title}</h3>
            <p style="font-family: 'PT Sans', sans-serif; color: #666; white-space: pre-wrap;">${item.content}</p>
          </div>
        `).join('')}
      </div>
    `).join('');
  };

  const openPrintWindow = (content: string, title: string) => {
    const printWindow = window.open('', '', 'height=800,width=800');
    if(printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>${title}</title>
            <style>
              @import url('https://fonts.googleapis.com/css2?family=PT+Sans:wght@400;700&display=swap');
              body { font-family: 'PT Sans', sans-serif; }
              .page-break { page-break-before: always; }
              @media print {
                body { -webkit-print-color-adjust: exact; }
              }
            </style>
          </head>
          <body>${content}</body>
        </html>
      `);
      printWindow.document.close();
      printWindow.focus();
      printWindow.print();
      printWindow.close();
    }
  };

  const printActiveTab = () => {
    if (activeTab) {
      const content = getPrintContent([activeTab]);
      openPrintWindow(content, `Imprimir: ${activeTab.title}`);
    }
  };

  const printAllTabs = () => {
    const content = getPrintContent(tabs);
    openPrintWindow(content, 'Imprimir Todas as Abas');
  };
  
  if (!isMounted) {
    return null; // or a loading spinner
  }

  return (
    <div className="container mx-auto p-4 md:p-8 flex flex-col min-h-screen font-body">
      <header className="text-center my-6 md:my-10">
        <h1 className="text-4xl md:text-5xl font-bold font-headline text-primary">Tabular Weaver</h1>
        <p className="text-muted-foreground mt-2">Seu gerador de prontuário universal</p>
      </header>

      <div id="tabs" className="flex items-center gap-2 mb-4 flex-wrap border-b pb-4">
        {tabs.map(tab => (
          <Button
            key={tab.id}
            variant={activeTabId === tab.id ? 'default' : 'outline'}
            onClick={() => setActiveTabId(tab.id)}
            className="group transition-all duration-300"
          >
            <span>
              {tab.title || `Aba`}
              <div
                role="button"
                tabIndex={0}
                onClick={(e) => { e.stopPropagation(); removeTab(tab.id); }}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); removeTab(tab.id); } }}
                className="ml-2 rounded-full w-5 h-5 inline-flex items-center justify-center opacity-50 group-hover:opacity-100 hover:bg-destructive/20"
                aria-label="Remover Aba"
              >
                <X className="h-3 w-3" />
              </div>
            </span>
          </Button>
        ))}
        <Button onClick={addTab} variant="ghost" size="sm"><Plus className="mr-2 h-4 w-4"/> Adicionar Aba</Button>
      </div>

      {activeTab && (
        <div id="editor-container" className="flex-grow space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Informações da Aba</CardTitle>
            </CardHeader>
            <CardContent id="tab-info" className="space-y-4">
              <Input
                id="tab-title"
                value={activeTab.title}
                onChange={(e) => updateTabInfo('title', e.target.value)}
                placeholder="Título da aba"
                aria-label="Título da Aba"
              />
              <Textarea
                id="tab-description"
                value={activeTab.description}
                onChange={(e) => updateTabInfo('description', e.target.value)}
                placeholder="Descrição da aba"
                aria-label="Descrição da Aba"
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
                <CardTitle>Itens do Prontuário</CardTitle>
            </CardHeader>
            <CardContent>
                <div id="new-item-container" className="p-4 mb-6 bg-muted rounded-lg space-y-4">
                  <h3 className="font-semibold">Adicionar Novo Item</h3>
                  <Input
                    id="new-item-title"
                    value={newItemTitle}
                    onChange={(e) => setNewItemTitle(e.target.value)}
                    placeholder="Título do item"
                    aria-label="Título do Novo Item"
                  />
                  <Textarea
                    id="new-item-content"
                    value={newItemContent}
                    onChange={(e) => setNewItemContent(e.target.value)}
                    placeholder="Conteúdo do item"
                    aria-label="Conteúdo do Novo Item"
                  />
                  <Button onClick={addNewItem}><Plus className="mr-2 h-4 w-4"/> Adicionar Item</Button>
                </div>

                <div id="list" className="space-y-4">
                  {activeTab.items.map((item) => (
                    <Card key={item.id} className="item p-4">
                      <div className="flex justify-end mb-2">
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => removeItem(item.id)}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                            <span className="sr-only">Remover Item</span>
                        </Button>
                      </div>
                      <div className="space-y-2">
                        <Input
                          value={item.title}
                          onChange={(e) => updateItem(item.id, 'title', e.target.value)}
                          placeholder="Título do item"
                          aria-label="Título do Item"
                          className="font-semibold"
                        />
                        <Textarea
                          value={item.content}
                          onChange={(e) => updateItem(item.id, 'content', e.target.value)}
                          placeholder="Conteúdo do item"
                          aria-label="Conteúdo do Item"
                        />
                      </div>
                    </Card>
                  ))}
                </div>
            </CardContent>
          </Card>
        </div>
      )}
      {!activeTab && tabs.length === 0 && (
        <div className="flex-grow flex flex-col items-center justify-center text-center text-muted-foreground">
          <p className="text-lg">Nenhuma aba encontrada.</p>
          <Button onClick={addTab} className="mt-4">Comece adicionando uma aba</Button>
        </div>
      )}
      
      <Card as="footer" id="buttons" className="mt-8">
        <CardHeader><CardTitle>Ações</CardTitle></CardHeader>
        <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-4 gap-4">
                <Button onClick={handleSave}><Save className="mr-2"/> Salvar</Button>
                <Button onClick={() => fileInputRef.current?.click()}><Upload className="mr-2"/> Carregar</Button>
                <Button onClick={runEncryptedSave}><Lock className="mr-2"/> Salvar Criptografado</Button>
                <Button onClick={() => encryptedFileInputRef.current?.click()}><Unlock className="mr-2"/> Carregar Criptografado</Button>
                <Button onClick={printActiveTab} variant="outline" className="col-span-2 md:col-span-2 lg:col-span-1"><Printer className="mr-2"/> Imprimir Aba Ativa</Button>
                <Button onClick={printAllTabs} variant="outline" className="col-span-2 md:col-span-2 lg:col-span-1"><Printer className="mr-2"/> Imprimir Tudo</Button>
            </div>
            <Input type="file" ref={fileInputRef} onChange={handleLoad} accept=".json" className="hidden" />
            <Input type="file" ref={encryptedFileInputRef} onChange={handleEncryptedLoad} accept=".txt" className="hidden" />
        </CardContent>
        <CardFooter>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Senha para criptografia"
              aria-label="Senha para criptografia"
            />
        </CardFooter>
      </Card>
    </div>
  );
}
