import React, { useState, useEffect } from 'react';
import { 
  Trash2, Plus, Users, Wallet, CheckCircle, CreditCard, 
  Calendar, Tag, ArrowRight, Palmtree, Sun, Waves, 
  MapPin, Coffee, Utensils, ShoppingBag, Car, Music 
} from 'lucide-react';
import { Participant, Expense, PaymentMethod, Settlement, Balance } from './types';
import { CATEGORIES, STORAGE_KEY } from './constants';
import { Button } from './components/Button';
import { Input, Select } from './components/Input';
import { formatCurrency } from './utils/money';
import { calculateBalances, calculateSettlements } from './services/tripService';

// --- Assets & Helpers ---

const getCategoryIcon = (category: string) => {
  switch (category) {
    case 'Alimentação': return <Utensils className="w-4 h-4" />;
    case 'Transporte': return <Car className="w-4 h-4" />;
    case 'Hospedagem': return <MapPin className="w-4 h-4" />;
    case 'Lazer': return <Music className="w-4 h-4" />;
    case 'Compras': return <ShoppingBag className="w-4 h-4" />;
    default: return <Tag className="w-4 h-4" />;
  }
};

const Avatar: React.FC<{ name: string; size?: 'sm' | 'md' | 'lg' }> = ({ name, size = 'md' }) => {
  const initials = name.slice(0, 2).toUpperCase();
  const sizes = { sm: 'w-8 h-8 text-xs', md: 'w-10 h-10 text-sm', lg: 'w-14 h-14 text-lg' };
  // Generate consistent pastel color from name
  const colors = ['bg-rose-100 text-rose-600', 'bg-teal-100 text-teal-600', 'bg-amber-100 text-amber-600', 'bg-indigo-100 text-indigo-600', 'bg-sky-100 text-sky-600'];
  const colorIndex = name.length % colors.length;
  
  return (
    <div className={`${sizes[size]} rounded-full ${colors[colorIndex]} flex items-center justify-center font-bold shadow-sm border-2 border-white`}>
      {initials}
    </div>
  );
};

// --- Subcomponents ---

// 1. Participant Setup Screen
const ParticipantSetup: React.FC<{
  participants: Participant[];
  setParticipants: React.Dispatch<React.SetStateAction<Participant[]>>;
  onComplete: () => void;
}> = ({ participants, setParticipants, onComplete }) => {
  const [newName, setNewName] = useState('');

  const addParticipant = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (newName.trim()) {
      setParticipants([...participants, { id: crypto.randomUUID(), name: newName.trim() }]);
      setNewName('');
    }
  };

  const removeParticipant = (id: string) => {
    setParticipants(participants.filter(p => p.id !== id));
  };

  return (
    <div className="min-h-screen bg-[#F7F7F7] flex flex-col items-center justify-center p-6">
      <div className="max-w-md w-full">
        <div className="text-center mb-10 animate-fade-in">
          <div className="mx-auto w-20 h-20 bg-white rounded-3xl shadow-xl flex items-center justify-center mb-6 transform -rotate-6">
            <Palmtree className="w-10 h-10 text-[#FF385C]" />
          </div>
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Vamos viajar!</h1>
          <p className="text-gray-500 mt-2 text-lg">Quem vai curtir essa aventura?</p>
        </div>

        <div className="bg-white rounded-3xl shadow-xl p-6 mb-6">
          <form onSubmit={addParticipant} className="relative mb-8">
            <Input
              placeholder="Nome do viajante"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              autoFocus
              className="pr-12"
            />
            <button 
              type="submit"
              disabled={!newName.trim()}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-[#FF385C] text-white rounded-xl hover:bg-[#D93250] disabled:opacity-50 transition-colors shadow-md"
            >
              <Plus className="w-5 h-5" />
            </button>
          </form>

          <div className="space-y-3 max-h-60 overflow-y-auto custom-scrollbar">
            {participants.length === 0 && (
              <div className="text-center py-8 opacity-50">
                <Users className="w-12 h-12 mx-auto text-gray-300 mb-2" />
                <p className="text-sm text-gray-400">Sua lista está vazia</p>
              </div>
            )}
            {participants.map((p) => (
              <div key={p.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-2xl hover:bg-gray-100 transition-colors border border-transparent hover:border-gray-200">
                <div className="flex items-center gap-3">
                  <Avatar name={p.name} />
                  <span className="font-semibold text-gray-800">{p.name}</span>
                </div>
                <button
                  onClick={() => removeParticipant(p.id)}
                  className="text-gray-400 hover:text-[#FF385C] hover:bg-rose-50 p-2 rounded-full transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <Button
          fullWidth
          onClick={onComplete}
          disabled={participants.length < 2}
          className="shadow-xl shadow-rose-200"
        >
          Começar a Trip <ArrowRight className="w-5 h-5 ml-1" />
        </Button>
        {participants.length < 2 && participants.length > 0 && (
          <p className="text-xs text-center text-gray-400 mt-4">Adicione pelo menos 2 pessoas</p>
        )}
      </div>
    </div>
  );
};

// 2. Add Expense Modal
const ExpenseForm: React.FC<{
  participants: Participant[];
  onAdd: (expense: Omit<Expense, 'id' | 'date'>) => void;
  onCancel: () => void;
}> = ({ participants, onAdd, onCancel }) => {
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [payerId, setPayerId] = useState(participants[0]?.id || '');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(PaymentMethod.CASH);
  const [installments, setInstallments] = useState('1');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseFloat(amount.replace(',', '.'));
    if (!title || isNaN(numAmount) || numAmount <= 0) return;

    onAdd({
      title,
      amount: numAmount,
      category,
      payerId,
      paymentMethod,
      installments: paymentMethod === PaymentMethod.INSTALLMENT ? parseInt(installments) : undefined,
    });
  };

  return (
    <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm flex items-end sm:items-center justify-center z-50 animate-fade-in p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-lg sm:rounded-3xl rounded-t-3xl shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Nova despesa</h2>
            <button onClick={onCancel} className="p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors">
              <span className="text-xl leading-none block">&times;</span>
            </button>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-5">
            <Input
              label="O que foi?"
              placeholder="Ex: Jantar no quiosque"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              autoFocus
            />
            
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Quanto custou?"
                type="number"
                step="0.01"
                placeholder="0,00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                icon={<span className="text-gray-500 font-bold text-sm">R$</span>}
              />
              <Select
                label="Categoria"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                options={CATEGORIES.map(c => ({ value: c, label: c }))}
              />
            </div>

            <Select
              label="Quem pagou?"
              value={payerId}
              onChange={(e) => setPayerId(e.target.value)}
              options={participants.map(p => ({ value: p.id, label: p.name }))}
            />

            <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
              <div className="grid grid-cols-2 gap-4">
                 <Select
                  label="Pagamento"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  options={[
                    { value: PaymentMethod.CASH, label: 'À Vista' },
                    { value: PaymentMethod.CREDIT, label: 'Crédito' },
                    { value: PaymentMethod.INSTALLMENT, label: 'Parcelado' }
                  ]}
                  className="bg-white"
                />
                {paymentMethod === PaymentMethod.INSTALLMENT && (
                  <Input
                    label="Parcelas"
                    type="number"
                    min="2"
                    max="48"
                    value={installments}
                    onChange={(e) => setInstallments(e.target.value)}
                    className="bg-white"
                  />
                )}
              </div>
            </div>

            <div className="pt-4 flex gap-3">
              <Button type="button" variant="ghost" onClick={onCancel} className="flex-1">
                Cancelar
              </Button>
              <Button type="submit" className="flex-1 shadow-lg shadow-rose-200">
                Salvar Despesa
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

// 3. Main Dashboard
const Dashboard: React.FC<{
  participants: Participant[];
  expenses: Expense[];
  onAddExpense: (expense: Omit<Expense, 'id' | 'date'>) => void;
  onDeleteExpense: (id: string) => void;
  onReset: () => void;
}> = ({ participants, expenses, onAddExpense, onDeleteExpense, onReset }) => {
  const [showForm, setShowForm] = useState(false);
  const [activeTab, setActiveTab] = useState<'expenses' | 'summary'>('expenses');

  const balances = calculateBalances(participants, expenses);
  const settlements = calculateSettlements(balances);
  const totalSpent = expenses.reduce((sum, e) => sum + e.amount, 0);

  const getParticipantName = (id: string) => participants.find(p => p.id === id)?.name || 'Alguém';

  return (
    <div className="min-h-screen bg-white pb-24">
      {/* Navbar */}
      <nav className="bg-white sticky top-0 z-20 border-b border-gray-100 px-4 py-3">
        <div className="max-w-3xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2 text-[#FF385C]">
            <Waves className="w-6 h-6" />
            <span className="font-extrabold text-xl tracking-tight text-gray-900">TripSplit</span>
          </div>
          <div className="flex -space-x-2">
            {participants.slice(0, 4).map(p => (
              <div key={p.id} className="ring-2 ring-white rounded-full">
                <Avatar name={p.name} size="sm" />
              </div>
            ))}
            {participants.length > 4 && (
              <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-xs text-gray-600 font-bold ring-2 ring-white">
                +{participants.length - 4}
              </div>
            )}
          </div>
        </div>
      </nav>

      <main className="max-w-3xl mx-auto">
        {/* Header Hero */}
        <div className="px-6 py-8 bg-gray-50">
          <div className="flex justify-between items-end">
             <div>
               <h2 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-1">Total da Viagem</h2>
               <div className="text-4xl font-black text-gray-900 tracking-tight">{formatCurrency(totalSpent)}</div>
             </div>
             <div className="text-right">
                <div className="text-xs font-bold text-gray-400 uppercase mb-1">Por pessoa</div>
                <div className="text-xl font-bold text-gray-700">{formatCurrency(totalSpent / (participants.length || 1))}</div>
             </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-100 sticky top-[65px] bg-white z-10">
          <button
            onClick={() => setActiveTab('expenses')}
            className={`flex-1 py-4 text-sm font-bold text-center border-b-2 transition-colors ${
              activeTab === 'expenses' ? 'border-gray-900 text-gray-900' : 'border-transparent text-gray-400 hover:text-gray-600'
            }`}
          >
            Extrato
          </button>
          <button
            onClick={() => setActiveTab('summary')}
            className={`flex-1 py-4 text-sm font-bold text-center border-b-2 transition-colors ${
              activeTab === 'summary' ? 'border-gray-900 text-gray-900' : 'border-transparent text-gray-400 hover:text-gray-600'
            }`}
          >
            Acertos
          </button>
        </div>

        <div className="p-4 sm:p-6">
          {activeTab === 'expenses' && (
            <div className="space-y-4 animate-fade-in pb-10">
              {expenses.length === 0 ? (
                <div className="text-center py-16 px-6">
                  <div className="w-24 h-24 bg-teal-50 rounded-full flex items-center justify-center mx-auto mb-6">
                    <Sun className="w-12 h-12 text-teal-400" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">Tudo calmo por aqui</h3>
                  <p className="text-gray-500">Aproveite a brisa! Quando alguém gastar algo, adicione aqui.</p>
                </div>
              ) : (
                expenses.map((expense) => (
                  <div key={expense.id} className="group bg-white rounded-2xl p-4 border border-gray-100 hover:border-gray-300 hover:shadow-md transition-all flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-gray-50 flex items-center justify-center text-gray-600 shrink-0">
                        {getCategoryIcon(expense.category)}
                      </div>
                      <div>
                        <h3 className="font-bold text-gray-900 leading-tight">{expense.title}</h3>
                        <p className="text-xs text-gray-500 mt-1 font-medium">
                          {getParticipantName(expense.payerId)} pagou
                          <span className="mx-1">•</span>
                          {new Date(expense.date).toLocaleDateString(undefined, { day: '2-digit', month: 'short' })}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-gray-900">{formatCurrency(expense.amount)}</div>
                      {expense.paymentMethod === PaymentMethod.INSTALLMENT && (
                        <div className="text-[10px] font-bold text-white bg-gray-900 px-2 py-0.5 rounded-full inline-block mt-1">
                          {expense.installments}x
                        </div>
                      )}
                      <button 
                        onClick={() => onDeleteExpense(expense.id)}
                        className="ml-2 p-2 text-gray-300 hover:text-rose-500 transition-colors sm:hidden group-hover:block absolute right-2 top-2 sm:static"
                      >
                         <span className="sr-only">Apagar</span>
                         <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'summary' && (
            <div className="space-y-8 animate-fade-in pb-10">
              
              {/* Who owes who */}
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-teal-500" /> Quem paga quem?
                </h3>
                {settlements.length === 0 ? (
                  <div className="bg-teal-50 p-6 rounded-3xl text-center border border-teal-100">
                     <p className="text-teal-800 font-bold text-lg">Tudo certo! 🎉</p>
                     <p className="text-teal-600 text-sm mt-1">As contas estão equilibradas.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {settlements.map((s, idx) => (
                      <div key={idx} className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between relative overflow-hidden">
                        <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-[#FF385C]"></div>
                        <div className="flex items-center gap-3 pl-2">
                           <Avatar name={getParticipantName(s.fromId)} size="sm" />
                           <div className="flex flex-col">
                              <span className="text-xs text-gray-400 font-bold uppercase">Envia</span>
                              <span className="font-bold text-gray-900">{getParticipantName(s.fromId)}</span>
                           </div>
                        </div>
                        
                        <div className="flex flex-col items-center px-2">
                          <span className="text-xs font-bold text-[#FF385C] bg-rose-50 px-2 py-1 rounded-full mb-1">
                            {formatCurrency(s.amount)}
                          </span>
                          <ArrowRight className="w-4 h-4 text-gray-300" />
                        </div>

                        <div className="flex items-center gap-3">
                           <div className="flex flex-col items-end">
                              <span className="text-xs text-gray-400 font-bold uppercase">Recebe</span>
                              <span className="font-bold text-gray-900">{getParticipantName(s.toId)}</span>
                           </div>
                           <Avatar name={getParticipantName(s.toId)} size="sm" />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Detailed Balances */}
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-4">Balanço Geral</h3>
                <div className="bg-white rounded-3xl shadow-sm border border-gray-200 overflow-hidden">
                  {balances.map((b) => (
                    <div key={b.participantId} className="flex justify-between items-center p-5 border-b last:border-0 border-gray-100 hover:bg-gray-50 transition-colors">
                      <div className="flex items-center gap-3">
                        <Avatar name={getParticipantName(b.participantId)} />
                        <div>
                          <span className="font-bold text-gray-900 block">{getParticipantName(b.participantId)}</span>
                          <span className="text-xs text-gray-500 font-medium">Pagou {formatCurrency(b.paid)}</span>
                        </div>
                      </div>
                      <div className={`font-bold text-lg ${b.balance >= 0 ? 'text-teal-600' : 'text-rose-500'}`}>
                        {b.balance > 0 ? '+' : ''}{formatCurrency(b.balance)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-8">
                 <Button variant="danger" onClick={onReset} className="w-full text-sm py-4 rounded-xl border-dashed">
                   Apagar viagem e começar nova
                 </Button>
              </div>
            </div>
          )}
        </div>
      </main>
      
      {/* Floating Action Button */}
      {activeTab === 'expenses' && (
        <Button variant="floating" onClick={() => setShowForm(true)}>
          <Plus className="w-6 h-6" />
        </Button>
      )}

      {showForm && (
        <ExpenseForm
          participants={participants}
          onAdd={(data) => {
            onAddExpense(data);
            setShowForm(false);
          }}
          onCancel={() => setShowForm(false)}
        />
      )}
    </div>
  );
};

// --- Main App ---

const App: React.FC = () => {
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [step, setStep] = useState<'SETUP' | 'DASHBOARD'>('SETUP');
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const data = JSON.parse(saved);
        if (data.participants && data.participants.length > 0) {
          setParticipants(data.participants);
          setExpenses(data.expenses || []);
          setStep('DASHBOARD');
        }
      } catch (e) {
        console.error("Failed to parse saved data");
      }
    }
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ participants, expenses }));
    }
  }, [participants, expenses, isLoaded]);

  const handleAddExpense = (data: Omit<Expense, 'id' | 'date'>) => {
    const newExpense: Expense = {
      ...data,
      id: crypto.randomUUID(),
      date: new Date().toISOString(),
    };
    setExpenses(prev => [newExpense, ...prev]);
  };

  const handleDeleteExpense = (id: string) => {
    if (confirm('Tem certeza que deseja remover?')) {
      setExpenses(prev => prev.filter(e => e.id !== id));
    }
  };

  const handleReset = () => {
    if (confirm('Isso vai apagar tudo! Tem certeza?')) {
      localStorage.removeItem(STORAGE_KEY);
      setParticipants([]);
      setExpenses([]);
      setStep('SETUP');
    }
  };

  if (!isLoaded) return <div className="min-h-screen bg-white" />;

  return (
    <div className="antialiased text-gray-900 font-sans bg-white h-full">
      {step === 'SETUP' ? (
        <ParticipantSetup 
          participants={participants} 
          setParticipants={setParticipants} 
          onComplete={() => setStep('DASHBOARD')} 
        />
      ) : (
        <Dashboard
          participants={participants}
          expenses={expenses}
          onAddExpense={handleAddExpense}
          onDeleteExpense={handleDeleteExpense}
          onReset={handleReset}
        />
      )}
    </div>
  );
};

export default App;