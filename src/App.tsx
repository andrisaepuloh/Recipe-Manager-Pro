import React, { useState, useEffect, useMemo, useCallback, Component, ReactNode } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ChefHat, 
  Truck, 
  LayoutGrid, 
  Plus, 
  Search, 
  ChevronRight, 
  Clock, 
  Users, 
  Star,
  Mail,
  Phone,
  Tag,
  X,
  Trash2,
  Edit2,
  Apple,
  Sparkles,
  Filter,
  Download,
  Upload,
  FileText,
  MoreHorizontal,
  ChevronLeft,
  Calculator,
  GripVertical,
  User as UserIcon,
  Settings,
  Shield,
  MapPin,
  Info
} from 'lucide-react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import Papa from 'papaparse';
import { GoogleGenAI } from "@google/genai";
import { Recipe, Supplier, Brand, Ingredient, MasterIngredient, UserProfile } from './types';
import { INITIAL_RECIPES, INITIAL_SUPPLIERS, INITIAL_BRANDS, COMMON_INGREDIENTS, COMMON_UNITS, INITIAL_MASTER_INGREDIENTS } from './constants';
import { cn } from './lib/utils';
import { 
  auth, 
  db, 
  googleProvider, 
  handleFirestoreError, 
  OperationType 
} from './firebase';
import { 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged, 
  User 
} from 'firebase/auth';
import { 
  collection, 
  doc, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  onSnapshot, 
  query, 
  where,
  getDocs,
  writeBatch
} from 'firebase/firestore';
import { LogIn, LogOut, AlertCircle } from 'lucide-react';

type Tab = 'recipes' | 'suppliers' | 'brands' | 'ingredients' | 'ai-dashboard' | 'profile';

class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean; errorInfo: string }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, errorInfo: '' };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true, errorInfo: error.message || String(error) };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#050505] flex items-center justify-center p-6">
          <div className="glass rounded-[32px] p-12 max-w-md w-full text-center border border-red-500/20">
            <div className="w-16 h-16 bg-red-500/10 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <AlertCircle className="w-8 h-8 text-red-500" />
            </div>
            <h2 className="text-2xl font-light mb-4 text-white">Something went wrong</h2>
            <p className="text-white/40 text-sm mb-8 leading-relaxed">
              {this.state.errorInfo.startsWith('{') ? 'A database error occurred. Please check your permissions.' : this.state.errorInfo}
            </p>
            <button 
              onClick={() => window.location.reload()}
              className="w-full py-4 bg-white text-black rounded-2xl font-bold hover:bg-white/90 transition-all"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

interface SortableInstructionProps {
  id: string;
  step: string;
  idx: number;
  onDelete: () => void;
  onEdit: () => void;
  isEditing: boolean;
  editingValue: string;
  onEditChange: (val: string) => void;
  onEditSave: () => void;
  onEditCancel: () => void;
}

const SortableInstruction: React.FC<SortableInstructionProps> = ({ 
  id, 
  step, 
  idx, 
  onDelete, 
  onEdit, 
  isEditing, 
  editingValue, 
  onEditChange, 
  onEditSave, 
  onEditCancel 
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 100 : 'auto',
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div 
      ref={setNodeRef} 
      style={style} 
      className={cn(
        "flex gap-4 bg-white/5 p-3 rounded-xl border border-white/5 group",
        isDragging && "shadow-2xl border-emerald-500/50 bg-emerald-500/5"
      )}
    >
      <div 
        {...attributes} 
        {...listeners} 
        className="cursor-grab active:cursor-grabbing text-white/10 hover:text-white/30 transition-colors flex items-center"
      >
        <GripVertical className="w-4 h-4" />
      </div>
      <span className="font-mono text-white/20 flex items-center">{String(idx + 1).padStart(2, '0')}</span>
      
      {isEditing ? (
        <div className="flex-1 flex gap-2">
          <input 
            type="text"
            autoFocus
            value={editingValue}
            onChange={(e) => onEditChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') onEditSave();
              if (e.key === 'Escape') onEditCancel();
            }}
            className="flex-1 bg-white/10 border border-white/20 rounded-lg px-3 py-1 text-sm focus:outline-none focus:border-emerald-500/50"
          />
          <button 
            onClick={onEditSave}
            className="text-[10px] font-bold uppercase tracking-widest text-emerald-400 hover:text-emerald-300"
          >
            Save
          </button>
        </div>
      ) : (
        <p className="text-sm flex-1 py-1">{step}</p>
      )}

      <div className="flex items-center gap-2">
        {!isEditing && (
          <button 
            type="button"
            onClick={onEdit}
            className="text-white/10 hover:text-white transition-colors opacity-0 group-hover:opacity-100"
          >
            <Edit2 className="w-4 h-4" />
          </button>
        )}
        <button 
          type="button"
          onClick={onDelete}
          className="text-white/10 hover:text-red-500 transition-colors"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}

function AppContent() {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>('recipes');
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [ingredientsList, setIngredientsList] = useState<MasterIngredient[]>([]);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    displayName: '',
    bio: '',
    phone: '',
    address: '',
    photoURL: ''
  });
  const [importData, setImportData] = useState<any[] | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importType, setImportType] = useState<'recipes' | 'ingredients' | null>(null);
  const [newMasterIngredient, setNewMasterIngredient] = useState<Partial<MasterIngredient>>({
    name: '',
    purchaseUnit: '',
    purchasePrice: 0,
    usageUnit: '',
    usagePrice: 0,
    conversionRatio: 1,
    yield: 100
  });

  const [newRecipe, setNewRecipe] = useState<Partial<Recipe>>({
    title: '',
    description: '',
    brandId: INITIAL_BRANDS[0].id,
    category: 'Main Course',
    ingredients: [],
    instructions: [],
    prepTime: '',
    cookTime: '',
    servings: 1,
    imageUrl: 'https://picsum.photos/seed/new/800/600',
    sellingPrice: 0,
    hppPercent: 0,
    profitPerPortion: 0,
    hppPerPortion: 0,
    totalIngredientCost: 0
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBrandId, setSelectedBrandId] = useState<string | null>(null);
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [isAddingRecipe, setIsAddingRecipe] = useState(false);
  const [isAddingIngredient, setIsAddingIngredient] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);
  const [editingIngredient, setEditingIngredient] = useState<MasterIngredient | null>(null);
  const [editingBrand, setEditingBrand] = useState<Brand | null>(null);
  const [recipeToDelete, setRecipeToDelete] = useState<Recipe | null>(null);
  const [ingredientToDelete, setIngredientToDelete] = useState<MasterIngredient | null>(null);
  const [brandToDelete, setBrandToDelete] = useState<Brand | null>(null);
  const [aiInsights, setAiInsights] = useState<{ title: string; desc: string; type: string }[]>([]);
  const [isGeneratingInsights, setIsGeneratingInsights] = useState(false);
  const [aiRecipePrompt, setAiRecipePrompt] = useState('');
  const [isGeneratingRecipe, setIsGeneratingRecipe] = useState(false);
  const [generatedRecipe, setGeneratedRecipe] = useState<Partial<Recipe> | null>(null);
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [activeIngredientMenuId, setActiveIngredientMenuId] = useState<string | null>(null);
  const [currentIngredient, setCurrentIngredient] = useState<Partial<Ingredient>>({
    name: '',
    amount: '',
    unit: ''
  });
  const [currentEditIngredient, setCurrentEditIngredient] = useState<Partial<Ingredient>>({
    name: '',
    amount: '',
    unit: ''
  });
  const [currentInstruction, setCurrentInstruction] = useState('');
  const [currentEditInstruction, setCurrentEditInstruction] = useState('');
  const [editingInstructionIndex, setEditingInstructionIndex] = useState<number | null>(null);
  const [editingInstructionValue, setEditingInstructionValue] = useState<string>('');

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Login failed", error);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Logout failed", error);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setIsAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // Sync Data from Firestore
  useEffect(() => {
    if (!user) {
      setRecipes([]);
      setSuppliers([]);
      setBrands([]);
      setIngredientsList([]);
      return;
    }

    const qRecipes = query(collection(db, 'recipes'), where('uid', '==', user.uid));
    const unsubRecipes = onSnapshot(qRecipes, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Recipe));
      setRecipes(data.sort((a, b) => a.title.localeCompare(b.title)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'recipes'));

    const qSuppliers = query(collection(db, 'suppliers'), where('uid', '==', user.uid));
    const unsubSuppliers = onSnapshot(qSuppliers, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Supplier));
      setSuppliers(data.sort((a, b) => a.name.localeCompare(b.name)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'suppliers'));

    const qBrands = query(collection(db, 'brands'), where('uid', '==', user.uid));
    const unsubBrands = onSnapshot(qBrands, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Brand));
      setBrands(data.sort((a, b) => a.name.localeCompare(b.name)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'brands'));

    const qIngredients = query(collection(db, 'master_ingredients'), where('uid', '==', user.uid));
    const unsubIngredients = onSnapshot(qIngredients, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as MasterIngredient));
      setIngredientsList(data.sort((a, b) => a.name.localeCompare(b.name)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'master_ingredients'));

    const unsubProfile = onSnapshot(doc(db, 'users', user.uid), (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        setUserProfile({ id: snapshot.id, ...data } as UserProfile);
        setProfileForm({
          displayName: data.displayName || user.displayName || '',
          bio: data.bio || '',
          phone: data.phone || '',
          address: data.address || '',
          photoURL: data.photoURL || user.photoURL || ''
        });
      } else {
        // Initialize profile if it doesn't exist
        const initialProfile = {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName || '',
          photoURL: user.photoURL || '',
          role: 'user',
          createdAt: new Date().toISOString()
        };
        setDoc(doc(db, 'users', user.uid), initialProfile).catch(err => 
          handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`)
        );
      }
    }, (err) => handleFirestoreError(err, OperationType.GET, `users/${user.uid}`));

    return () => {
      unsubRecipes();
      unsubSuppliers();
      unsubBrands();
      unsubIngredients();
      unsubProfile();
    };
  }, [user]);

  // Bootstrap initial data if empty
  useEffect(() => {
    const bootstrap = async () => {
      if (!user || !isAuthReady) return;
      
      const collectionsToCheck = [
        { name: 'brands', data: INITIAL_BRANDS },
        { name: 'suppliers', data: INITIAL_SUPPLIERS },
        { name: 'master_ingredients', data: INITIAL_MASTER_INGREDIENTS },
        { name: 'recipes', data: INITIAL_RECIPES }
      ];

      for (const coll of collectionsToCheck) {
        const snap = await getDocs(query(collection(db, coll.name), where('uid', '==', user.uid)));
        if (snap.empty) {
          const batch = writeBatch(db);
          coll.data.forEach(item => {
            const ref = doc(collection(db, coll.name));
            batch.set(ref, { ...item, uid: user.uid, id: ref.id });
          });
          await batch.commit();
          console.log(`Bootstrapped ${coll.name} for user ${user.uid}`);
        }
      }
    };
    bootstrap();
  }, [user, isAuthReady]);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent, type: 'new' | 'edit') => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      if (type === 'new') {
        const oldIndex = parseInt(active.id as string);
        const newIndex = parseInt(over.id as string);
        setNewRecipe({
          ...newRecipe,
          instructions: arrayMove(newRecipe.instructions || [], oldIndex, newIndex)
        });
      } else {
        const oldIndex = parseInt(active.id as string);
        const newIndex = parseInt(over.id as string);
        setEditingRecipe({
          ...editingRecipe,
          instructions: arrayMove(editingRecipe.instructions || [], oldIndex, newIndex)
        });
      }
    }
  };

  const downloadCSV = (data: any[], filename: string) => {
    const csv = Papa.unparse(data);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportTemplate = () => {
    if (activeTab === 'recipes') {
      const template = [{
        title: 'Example Recipe',
        description: 'A delicious example',
        brandId: brands[0]?.id || '',
        servings: 4,
        category: 'Main Course',
        sellingPrice: 50000,
        instructions: 'Step 1|Step 2|Step 3',
        prepTime: '15 mins',
        cookTime: '30 mins'
      }];
      downloadCSV(template, 'recipe_template.csv');
    } else if (activeTab === 'ingredients') {
      const template = [{
        name: 'Example Ingredient',
        purchaseUnit: 'kg',
        purchasePrice: 10000,
        usageUnit: 'gr',
        conversionRatio: 1000,
        yield: 100
      }];
      downloadCSV(template, 'ingredient_template.csv');
    }
  };

  const handleExport = () => {
    if (activeTab === 'recipes') {
      const data = recipes.map(r => ({
        title: r.title,
        description: r.description,
        brandId: r.brandId,
        servings: r.servings,
        category: r.category,
        sellingPrice: r.sellingPrice,
        instructions: r.instructions.join('|'),
        prepTime: r.prepTime,
        cookTime: r.cookTime
      }));
      downloadCSV(data, 'recipes_export.csv');
    } else if (activeTab === 'ingredients') {
      const data = ingredientsList.map(i => ({
        name: i.name,
        purchaseUnit: i.purchaseUnit,
        purchasePrice: i.purchasePrice,
        usageUnit: i.usageUnit,
        conversionRatio: i.conversionRatio,
        yield: i.yield
      }));
      downloadCSV(data, 'ingredients_export.csv');
    }
  };

  const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        setImportData(results.data);
        setImportType(activeTab === 'recipes' ? 'recipes' : 'ingredients');
        setShowImportModal(true);
        event.target.value = '';
      }
    });
  };

  const confirmImport = async (mode: 'append' | 'replace') => {
    if (!importData || !importType || !user) return;
    
    try {
      const batch = writeBatch(db);
      const collectionName = importType === 'recipes' ? 'recipes' : 'master_ingredients';
      
      if (mode === 'replace') {
        const existingDocs = importType === 'recipes' ? recipes : ingredientsList;
        existingDocs.forEach(docItem => {
          batch.delete(doc(db, collectionName, docItem.id));
        });
      }
      
      importData.forEach((row: any) => {
        const ref = doc(collection(db, collectionName));
        let data: any = { uid: user.uid, id: ref.id };
        
        if (importType === 'recipes') {
          data = {
            ...data,
            title: row.title || 'Untitled',
            description: row.description || '',
            brandId: row.brandId || brands[0]?.id || '',
            category: row.category || 'Main Course',
            servings: parseInt(row.servings) || 1,
            sellingPrice: parseFloat(row.sellingPrice) || 0,
            instructions: row.instructions ? row.instructions.split('|') : [],
            prepTime: row.prepTime || '',
            cookTime: row.cookTime || '',
            ingredients: [],
            hppPercent: 0,
            profitPerPortion: 0,
            hppPerPortion: 0,
            totalIngredientCost: 0
          };
        } else {
          const purchasePrice = parseFloat(row.purchasePrice) || 0;
          const conversionRatio = parseFloat(row.conversionRatio) || 1;
          data = {
            ...data,
            name: row.name || 'Untitled',
            purchaseUnit: row.purchaseUnit || '',
            purchasePrice: purchasePrice,
            usageUnit: row.usageUnit || '',
            conversionRatio: conversionRatio,
            yield: parseFloat(row.yield) || 100,
            usagePrice: purchasePrice / conversionRatio
          };
        }
        batch.set(ref, data);
      });
      
      await batch.commit();
      setShowImportModal(false);
      setImportData(null);
      setImportType(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, importType === 'recipes' ? 'recipes' : 'master_ingredients');
    }
  };

  useEffect(() => {
    if (newMasterIngredient.purchasePrice && newMasterIngredient.conversionRatio) {
      const calculatedUsagePrice = newMasterIngredient.purchasePrice / newMasterIngredient.conversionRatio;
      if (calculatedUsagePrice !== newMasterIngredient.usagePrice) {
        setNewMasterIngredient(prev => ({ ...prev, usagePrice: Number(calculatedUsagePrice.toFixed(2)) }));
      }
    }
  }, [newMasterIngredient.purchasePrice, newMasterIngredient.conversionRatio]);

  // Automatic Recipe Calculations
  useEffect(() => {
    const totalCost = (newRecipe.ingredients || []).reduce((sum, ing) => {
      const master = ingredientsList.find(mi => mi.name === ing.name);
      if (master) {
        return sum + (Number(ing.amount) * master.usagePrice);
      }
      return sum;
    }, 0);

    const hppPerPortion = totalCost / (newRecipe.servings || 1);
    const sellingPrice = newRecipe.sellingPrice || 0;
    const profitPerPortion = sellingPrice - hppPerPortion;
    const hppPercent = sellingPrice > 0 ? (hppPerPortion / sellingPrice) * 100 : 0;

    setNewRecipe(prev => ({
      ...prev,
      totalIngredientCost: Number(totalCost.toFixed(2)),
      hppPerPortion: Number(hppPerPortion.toFixed(2)),
      profitPerPortion: Number(profitPerPortion.toFixed(2)),
      hppPercent: Number(hppPercent.toFixed(2))
    }));
  }, [newRecipe.ingredients, newRecipe.servings, newRecipe.sellingPrice, ingredientsList]);

  useEffect(() => {
    if (!editingRecipe) return;
    const totalCost = (editingRecipe.ingredients || []).reduce((sum, ing) => {
      const master = ingredientsList.find(mi => mi.name === ing.name);
      if (master) {
        return sum + (Number(ing.amount) * master.usagePrice);
      }
      return sum;
    }, 0);

    const hppPerPortion = totalCost / (editingRecipe.servings || 1);
    const sellingPrice = editingRecipe.sellingPrice || 0;
    const profitPerPortion = sellingPrice - hppPerPortion;
    const hppPercent = sellingPrice > 0 ? (hppPerPortion / sellingPrice) * 100 : 0;

    if (
      editingRecipe.totalIngredientCost !== Number(totalCost.toFixed(2)) ||
      editingRecipe.hppPerPortion !== Number(hppPerPortion.toFixed(2)) ||
      editingRecipe.profitPerPortion !== Number(profitPerPortion.toFixed(2)) ||
      editingRecipe.hppPercent !== Number(hppPercent.toFixed(2))
    ) {
      setEditingRecipe(prev => prev ? ({
        ...prev,
        totalIngredientCost: Number(totalCost.toFixed(2)),
        hppPerPortion: Number(hppPerPortion.toFixed(2)),
        profitPerPortion: Number(profitPerPortion.toFixed(2)),
        hppPercent: Number(hppPercent.toFixed(2))
      }) : null);
    }
  }, [editingRecipe?.ingredients, editingRecipe?.servings, editingRecipe?.sellingPrice, ingredientsList]);

  const handleAddRecipe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    
    const recipeData = {
      ...newRecipe,
      ingredients: newRecipe.ingredients || [],
      instructions: newRecipe.instructions || [],
      sellingPrice: newRecipe.sellingPrice || 0,
      hppPercent: newRecipe.hppPercent || 0,
      profitPerPortion: newRecipe.profitPerPortion || 0,
      hppPerPortion: newRecipe.hppPerPortion || 0,
      totalIngredientCost: newRecipe.totalIngredientCost || 0,
      uid: user.uid
    };

    try {
      const newDocRef = doc(collection(db, 'recipes'));
      await setDoc(newDocRef, { ...recipeData, id: newDocRef.id });
      setIsAddingRecipe(false);
      setCurrentIngredient({ name: '', amount: '', unit: '' });
      setNewRecipe({
        title: '',
        description: '',
        brandId: brands[0]?.id || '',
        category: 'Main Course',
        ingredients: [],
        instructions: [],
        prepTime: '',
        cookTime: '',
        servings: 1,
        imageUrl: 'https://picsum.photos/seed/new/800/600',
        sellingPrice: 0,
        hppPercent: 0,
        profitPerPortion: 0,
        hppPerPortion: 0,
        totalIngredientCost: 0
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'recipes');
    }
  };

  const handleUpdateRecipe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRecipe || !user) return;
    
    try {
      await updateDoc(doc(db, 'recipes', editingRecipe.id), { ...editingRecipe });
      setEditingRecipe(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `recipes/${editingRecipe.id}`);
    }
  };

  const handleDeleteRecipe = async () => {
    if (!recipeToDelete || !user) return;
    try {
      await deleteDoc(doc(db, 'recipes', recipeToDelete.id));
      setRecipeToDelete(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `recipes/${recipeToDelete.id}`);
    }
  };

  const handleAddIngredient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const ingredientData = {
      ...newMasterIngredient,
      yield: newMasterIngredient.yield || 100,
      uid: user.uid
    };

    try {
      const newDocRef = doc(collection(db, 'master_ingredients'));
      await setDoc(newDocRef, { ...ingredientData, id: newDocRef.id });
      setIsAddingIngredient(false);
      setNewMasterIngredient({
        name: '',
        purchaseUnit: '',
        purchasePrice: 0,
        usageUnit: '',
        usagePrice: 0,
        conversionRatio: 1,
        yield: 100
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'master_ingredients');
    }
  };

  const handleUpdateIngredient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingIngredient || !user) return;
    try {
      await updateDoc(doc(db, 'master_ingredients', editingIngredient.id), { ...editingIngredient });
      setEditingIngredient(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `master_ingredients/${editingIngredient.id}`);
    }
  };

  const handleUpdateBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBrand || !user) return;
    try {
      await updateDoc(doc(db, 'brands', editingBrand.id), { ...editingBrand });
      setEditingBrand(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `brands/${editingBrand.id}`);
    }
  };

  const handleDeleteBrand = async () => {
    if (!brandToDelete || !user) return;
    try {
      await deleteDoc(doc(db, 'brands', brandToDelete.id));
      setBrandToDelete(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `brands/${brandToDelete.id}`);
    }
  };

  const handleDeleteIngredient = async () => {
    if (!ingredientToDelete || !user) return;
    try {
      await deleteDoc(doc(db, 'master_ingredients', ingredientToDelete.id));
      setIngredientToDelete(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `master_ingredients/${ingredientToDelete.id}`);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        ...profileForm,
        updatedAt: new Date().toISOString()
      });
      setIsEditingProfile(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const generateAIInsights = async () => {
    if (!process.env.GEMINI_API_KEY) {
      console.warn("GEMINI_API_KEY not found in environment");
      return;
    }
    setIsGeneratingInsights(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Analisis data kuliner berikut dan berikan 3 wawasan strategis untuk pemilik restoran dalam Bahasa Indonesia.
        Resep: ${JSON.stringify(recipes.map(r => ({ title: r.title, hpp: r.hppPercent, price: r.sellingPrice })))}
        Bahan: ${JSON.stringify(ingredientsList.map(i => ({ name: i.name, price: i.purchasePrice })))}
        Brand: ${JSON.stringify(brands.map(b => b.name))}
        
        Berikan respons dalam format JSON sebagai array objek dengan 'title', 'desc', dan 'type' (misalnya, 'Pasar', 'Kreatif', 'Efisiensi').`,
        config: {
          responseMimeType: "application/json",
        }
      });
      
      const text = response.text;
      if (text) {
        const insights = JSON.parse(text);
        setAiInsights(insights);
      }
    } catch (error) {
      console.error("Error generating AI insights:", error);
    } finally {
      setIsGeneratingInsights(false);
    }
  };

  const generateRecipeWithAI = async () => {
    if (!aiRecipePrompt || !process.env.GEMINI_API_KEY) return;
    setIsGeneratingRecipe(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Buat resep profesional yang mendetail berdasarkan perintah ini: "${aiRecipePrompt}". 
        Seluruh teks harus dalam Bahasa Indonesia.
        Respons harus dalam format JSON sesuai dengan struktur ini:
        {
          "title": "Nama Resep",
          "description": "Deskripsi singkat",
          "category": "Main Course/Appetizer/dll",
          "prepTime": "20 menit",
          "cookTime": "30 menit",
          "servings": 4,
          "ingredients": [
            { "name": "Nama Bahan", "amount": "100", "unit": "gr" }
          ],
          "instructions": ["Langkah 1", "Langkah 2"]
        }`,
        config: {
          responseMimeType: "application/json",
        }
      });
      
      const text = response.text;
      if (text) {
        const recipeData = JSON.parse(text);
        setGeneratedRecipe(recipeData);
      }
    } catch (error) {
      console.error("Error generating recipe:", error);
    } finally {
      setIsGeneratingRecipe(false);
    }
  };

  const handleApplyGeneratedRecipe = () => {
    if (!generatedRecipe) return;
    setNewRecipe({
      ...newRecipe,
      ...generatedRecipe,
      brandId: brands[0]?.id || ''
    });
    setIsAddingRecipe(true);
    setGeneratedRecipe(null);
    setAiRecipePrompt('');
    setActiveTab('recipes');
  };

  useEffect(() => {
    if (activeTab === 'ai-dashboard' && aiInsights.length === 0) {
      generateAIInsights();
    }
  }, [activeTab]);

  // Filtered data
  const filteredRecipes = recipes.filter(r => {
    const matchesSearch = r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         r.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesBrand = selectedBrandId ? r.brandId === selectedBrandId : true;
    return matchesSearch && matchesBrand;
  });

  const filteredSuppliers = suppliers.filter(s => 
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredBrands = brands.filter(b => 
    b.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredIngredients = ingredientsList.filter(ing => 
    ing.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!isAuthReady) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center p-6">
        <div className="atmosphere" />
        <div className="glass rounded-[40px] p-12 max-w-md w-full text-center relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 blur-[100px] -z-10" />
          <div className="w-20 h-20 bg-white rounded-[24px] flex items-center justify-center mx-auto mb-8 shadow-2xl">
            <ChefHat className="text-black w-10 h-10" />
          </div>
          <h1 className="text-4xl font-light mb-4 tracking-tight">Culinary Cloud</h1>
          <p className="text-white/40 text-sm mb-10 leading-relaxed">
            Manage your recipes, suppliers, and brands with real-time cloud synchronization.
          </p>
          <button 
            onClick={handleLogin}
            className="w-full py-4 bg-white text-black rounded-2xl font-bold hover:bg-white/90 transition-all flex items-center justify-center gap-3"
          >
            <LogIn className="w-5 h-5" />
            Sign in with Google
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-transparent text-white selection:bg-emerald-500/20">
      <div className="atmosphere" />
      {/* Sidebar */}
      <nav className="fixed left-0 top-0 h-full w-16 flex flex-col items-center py-6 border-r border-white/5 bg-black/20 backdrop-blur-3xl z-50">
        <div className="mb-8">
          <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center">
            <ChefHat className="text-black w-6 h-6" />
          </div>
        </div>
        
        <div className="flex flex-col gap-4">
          <NavIcon 
            icon={<Sparkles />} 
            active={activeTab === 'ai-dashboard'} 
            onClick={() => setActiveTab('ai-dashboard')}
            label="Dashboard AI"
            color="text-purple-400"
          />
          <div className="w-8 h-[1px] bg-white/5 mx-auto my-2" />
          <NavIcon 
            icon={<LayoutGrid />} 
            active={activeTab === 'recipes'} 
            onClick={() => setActiveTab('recipes')}
            label="Recipes"
          />
          <NavIcon 
            icon={<Apple />} 
            active={activeTab === 'ingredients'} 
            onClick={() => setActiveTab('ingredients')}
            label="Ingredients"
          />
          <NavIcon 
            icon={<Tag />} 
            active={activeTab === 'brands'} 
            onClick={() => setActiveTab('brands')}
            label="Brands"
          />
          <NavIcon 
            icon={<Truck />} 
            active={activeTab === 'suppliers'} 
            onClick={() => setActiveTab('suppliers')}
            label="Suppliers"
          />
          <NavIcon 
            icon={<UserIcon />} 
            active={activeTab === 'profile'} 
            onClick={() => setActiveTab('profile')}
            label="Profile"
          />
          <button 
            onClick={handleLogout}
            className="w-12 h-12 flex items-center justify-center text-white/20 hover:text-red-400 transition-all mt-4"
            title="Sign Out"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-auto mb-6 flex flex-col items-center gap-3 w-full px-2">
          <div className="w-8 h-[1px] bg-white/10 mx-auto" />
          <p className="text-[8px] font-bold uppercase tracking-[0.2em] text-white/30 text-center mb-1">Brands</p>
          <div className="flex flex-col gap-2 w-full">
            {brands.map(brand => (
              <button 
                key={brand.id}
                onClick={() => setSelectedBrandId(selectedBrandId === brand.id ? null : brand.id)}
                className={cn(
                  "w-full aspect-square rounded-xl border flex items-center justify-center text-[9px] font-bold uppercase transition-all duration-300 overflow-hidden group relative",
                  selectedBrandId === brand.id 
                    ? "border-emerald-500 bg-emerald-500/10 text-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.2)]" 
                    : "border-white/5 text-white/20 hover:border-white/20 hover:bg-white/5"
                )}
                title={brand.name}
              >
                <span className="relative z-10">{brand.name.split(' ').map(n => n[0]).join('')}</span>
                <div className={cn(
                  "absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity",
                  selectedBrandId === brand.id && "opacity-100"
                )} />
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="pl-16 min-h-screen">
        <header className="p-8 flex items-center justify-between border-b border-white/5 sticky top-0 bg-[#050505]/80 backdrop-blur-md z-40">
          <div>
            <h1 className="text-3xl font-light tracking-tight text-gradient">
              {activeTab === 'recipes' && 'Recipe Library'}
              {activeTab === 'suppliers' && 'Suppliers Network'}
              {activeTab === 'brands' && 'Brand Portfolio'}
              {activeTab === 'ingredients' && 'Ingredients Master'}
            </h1>
            <p className="text-white/40 text-sm mt-1">
              Manage your culinary assets and partnerships
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
              <input 
                type="text" 
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-white/5 border border-white/10 rounded-full pl-10 pr-4 py-2 text-sm focus:outline-none focus:border-white/30 transition-colors w-64"
              />
            </div>
            <button 
              onClick={() => {
                if (activeTab === 'recipes') setIsAddingRecipe(true);
                else if (activeTab === 'ingredients') setIsAddingIngredient(true);
                else alert(`Adding new ${activeTab.slice(0, -1)} is coming soon!`);
              }}
              className="bg-white text-black px-4 py-2 rounded-full text-sm font-medium flex items-center gap-2 hover:bg-white/90 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add {activeTab.slice(0, -1)}
            </button>
          </div>
        </header>

        <div className="p-8">
          <AnimatePresence mode="wait">
            {activeTab === 'ai-dashboard' && (
              <motion.div 
                key="ai-dashboard"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="max-w-6xl mx-auto space-y-8"
              >
                {/* AI Recipe Generator Section */}
                <div className="glass rounded-[40px] p-12 overflow-hidden relative group">
                  <div className="absolute top-0 right-0 w-64 h-64 bg-purple-500/10 blur-[100px] -z-10 group-hover:bg-purple-500/20 transition-all" />
                  <div className="max-w-2xl">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="w-10 h-10 bg-purple-500/20 rounded-xl flex items-center justify-center">
                        <Sparkles className="text-purple-400 w-5 h-5" />
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-purple-400">Asisten Dapur AI</span>
                    </div>
                    <h2 className="text-4xl font-light mb-4 tracking-tight">Buat Resep Baru dengan AI</h2>
                    <p className="text-white/40 text-lg mb-8 leading-relaxed">
                      Deskripsikan hidangan yang ingin Anda buat, dan Gemini akan menghasilkan resep profesional lengkap dengan bahan dan instruksi.
                    </p>
                    
                    <div className="flex gap-4">
                      <input 
                        type="text" 
                        placeholder="misal, 'Beef Rendang modern dengan minyak truffle'..."
                        value={aiRecipePrompt}
                        onChange={(e) => setAiRecipePrompt(e.target.value)}
                        className="flex-1 bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-purple-500/50 transition-all"
                        onKeyDown={(e) => e.key === 'Enter' && generateRecipeWithAI()}
                      />
                      <button 
                        onClick={generateRecipeWithAI}
                        disabled={isGeneratingRecipe || !aiRecipePrompt}
                        className="bg-purple-500 hover:bg-purple-600 disabled:opacity-50 text-white px-8 py-4 rounded-2xl font-bold transition-all flex items-center gap-2"
                      >
                        {isGeneratingRecipe ? (
                          <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                        ) : (
                          <Sparkles className="w-5 h-5" />
                        )}
                        Buat Resep
                      </button>
                    </div>
                  </div>

                  {/* Generated Recipe Preview */}
                  <AnimatePresence>
                    {generatedRecipe && (
                      <motion.div 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 20 }}
                        className="mt-12 p-8 bg-white/5 rounded-3xl border border-white/10"
                      >
                        <div className="flex justify-between items-start mb-8">
                          <div>
                            <h3 className="text-2xl font-medium mb-2">{generatedRecipe.title}</h3>
                            <p className="text-white/40 text-sm">{generatedRecipe.description}</p>
                          </div>
                          <button 
                            onClick={handleApplyGeneratedRecipe}
                            className="bg-white text-black px-6 py-3 rounded-xl font-bold text-sm hover:bg-white/90 transition-all flex items-center gap-2"
                          >
                            Terapkan ke Resep Baru
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                          <div>
                            <h4 className="text-[10px] font-bold uppercase tracking-widest text-white/20 mb-4">Bahan-bahan</h4>
                            <div className="space-y-2">
                              {generatedRecipe.ingredients?.map((ing, idx) => (
                                <div key={idx} className="flex justify-between text-sm py-2 border-b border-white/5">
                                  <span className="text-white/60">{ing.name}</span>
                                  <span className="text-white/80 font-medium">{ing.amount} {ing.unit}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                          <div>
                            <h4 className="text-[10px] font-bold uppercase tracking-widest text-white/20 mb-4">Instruksi</h4>
                            <div className="space-y-3">
                              {generatedRecipe.instructions?.map((step, idx) => (
                                <div key={idx} className="flex gap-4 text-sm">
                                  <span className="text-purple-400 font-bold">{idx + 1}.</span>
                                  <span className="text-white/60">{step}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <div className="glass rounded-[32px] p-12">
                  <div className="flex justify-between items-center mb-12">
                    <div>
                      <h3 className="text-2xl font-light mb-2">Wawasan Kuliner Cerdas</h3>
                      <p className="text-white/40 text-sm">Kecerdasan berbasis AI untuk operasional Anda</p>
                    </div>
                    <button 
                      onClick={generateAIInsights}
                      disabled={isGeneratingInsights}
                      className="px-4 py-2 bg-purple-500/10 border border-purple-500/20 rounded-full text-purple-400 text-[10px] font-bold uppercase tracking-widest hover:bg-purple-500/20 transition-all disabled:opacity-50"
                    >
                      {isGeneratingInsights ? 'Memperbarui...' : 'Perbarui Wawasan'}
                    </button>
                  </div>

                  <div className="space-y-6">
                    {isGeneratingInsights ? (
                      <div className="flex flex-col items-center justify-center py-20 space-y-4">
                        <div className="w-12 h-12 border-4 border-purple-500/20 border-t-purple-500 rounded-full animate-spin" />
                        <p className="text-white/40 text-sm animate-pulse">Gemini sedang menganalisis data kuliner Anda...</p>
                      </div>
                    ) : aiInsights.length > 0 ? (
                      aiInsights.map((insight, idx) => (
                        <div key={idx} className="flex items-start gap-6 p-6 rounded-2xl bg-white/5 border border-white/5 hover:border-white/10 transition-all cursor-pointer group">
                          <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center shrink-0 group-hover:bg-purple-500/20 transition-colors">
                            <Sparkles className="w-5 h-5 text-white/20 group-hover:text-purple-400" />
                          </div>
                          <div>
                            <div className="flex items-center gap-3 mb-1">
                              <h4 className="font-medium">{insight.title}</h4>
                              <span className="text-[8px] font-bold uppercase tracking-widest px-2 py-0.5 bg-white/5 rounded text-white/40">{insight.type}</span>
                            </div>
                            <p className="text-sm text-white/40">{insight.desc}</p>
                          </div>
                          <ChevronRight className="ml-auto w-4 h-4 text-white/10 group-hover:text-white/40 transition-all" />
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-20">
                        <p className="text-white/20 italic">Belum ada wawasan yang dihasilkan. Klik 'Perbarui Wawasan' untuk memulai.</p>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'profile' && user && (
              <motion.div 
                key="profile"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="max-w-4xl mx-auto"
              >
                <div className="flex items-center justify-between mb-12">
                  <div className="flex items-center gap-6">
                    <div className="w-24 h-24 bg-white/5 rounded-[32px] p-1 border border-white/10 overflow-hidden">
                      {user.photoURL ? (
                        <img src={user.photoURL} alt={user.displayName || ''} className="w-full h-full object-cover rounded-[28px]" referrerPolicy="no-referrer" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-emerald-500/10 text-emerald-500">
                          <UserIcon className="w-10 h-10" />
                        </div>
                      )}
                    </div>
                    <div>
                      <h1 className="text-4xl font-light tracking-tight">{userProfile?.displayName || user.displayName || 'Chef'}</h1>
                      <p className="text-white/40 flex items-center gap-2 mt-1">
                        <Mail className="w-4 h-4" />
                        {user.email}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setIsEditingProfile(!isEditingProfile)}
                    className="px-6 py-3 bg-white/5 border border-white/10 rounded-2xl text-sm font-bold hover:bg-white/10 transition-all flex items-center gap-2"
                  >
                    <Edit2 className="w-4 h-4" />
                    {isEditingProfile ? 'Cancel' : 'Edit Profile'}
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  <div className="lg:col-span-2 space-y-8">
                    {isEditingProfile ? (
                      <form onSubmit={handleUpdateProfile} className="glass rounded-[40px] p-10 space-y-8">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="space-y-2">
                            <label className="text-xs uppercase tracking-widest text-white/30 font-bold ml-1">Display Name</label>
                            <input
                              type="text"
                              value={profileForm.displayName}
                              onChange={(e) => setProfileForm({ ...profileForm, displayName: e.target.value })}
                              className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all"
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-xs uppercase tracking-widest text-white/30 font-bold ml-1">Phone Number</label>
                            <input
                              type="text"
                              value={profileForm.phone}
                              onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                              className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all"
                            />
                          </div>
                        </div>

                          <div className="space-y-2">
                            <label className="text-xs uppercase tracking-widest text-white/30 font-bold ml-1">Profile Picture URL</label>
                            <div className="flex gap-4 items-center">
                              <div className="w-16 h-16 bg-white/5 rounded-2xl border border-white/10 overflow-hidden flex-shrink-0">
                                {profileForm.photoURL ? (
                                  <img src={profileForm.photoURL} alt="Preview" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-white/20">
                                    <UserIcon className="w-6 h-6" />
                                  </div>
                                )}
                              </div>
                              <input
                                type="text"
                                value={profileForm.photoURL}
                                onChange={(e) => setProfileForm({ ...profileForm, photoURL: e.target.value })}
                                className="flex-1 bg-white/5 border border-white/10 rounded-2xl px-6 py-4 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all"
                                placeholder="https://example.com/photo.jpg"
                              />
                            </div>
                          </div>

                        <div className="space-y-2">
                          <label className="text-xs uppercase tracking-widest text-white/30 font-bold ml-1">Bio</label>
                          <textarea
                            value={profileForm.bio}
                            onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                            rows={3}
                            className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all resize-none"
                            placeholder="Tell us about your culinary journey..."
                          />
                        </div>

                        <div className="space-y-2">
                          <label className="text-xs uppercase tracking-widest text-white/30 font-bold ml-1">Address</label>
                          <input
                            type="text"
                            value={profileForm.address}
                            onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                            className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all"
                          />
                        </div>

                        <button
                          type="submit"
                          className="w-full py-4 bg-emerald-500 text-white rounded-2xl font-bold hover:bg-emerald-600 transition-all shadow-lg shadow-emerald-500/20"
                        >
                          Save Changes
                        </button>
                      </form>
                    ) : (
                      <div className="space-y-8">
                        <div className="glass rounded-[40px] p-10">
                          <h3 className="text-xs uppercase tracking-widest text-white/30 font-bold mb-6 flex items-center gap-2">
                            <Info className="w-4 h-4" />
                            About Me
                          </h3>
                          <p className="text-white/80 leading-relaxed italic">
                            {userProfile?.bio || "No bio added yet. Tell us about your culinary expertise!"}
                          </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                          <div className="glass rounded-[40px] p-10">
                            <h3 className="text-xs uppercase tracking-widest text-white/30 font-bold mb-6 flex items-center gap-2">
                              <Phone className="w-4 h-4" />
                              Contact
                            </h3>
                            <p className="text-white/80">{userProfile?.phone || "Not provided"}</p>
                          </div>
                          <div className="glass rounded-[40px] p-10">
                            <h3 className="text-xs uppercase tracking-widest text-white/30 font-bold mb-6 flex items-center gap-2">
                              <MapPin className="w-4 h-4" />
                              Location
                            </h3>
                            <p className="text-white/80">{userProfile?.address || "Not provided"}</p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="space-y-8">
                    <div className="glass rounded-[40px] p-10 relative overflow-hidden">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 blur-3xl -z-10" />
                      <h3 className="text-xs uppercase tracking-widest text-white/30 font-bold mb-6 flex items-center gap-2">
                        <Shield className="w-4 h-4" />
                        Account Security
                      </h3>
                      <div className="space-y-6">
                        <div>
                          <p className="text-xs text-white/40 mb-1">Account Type</p>
                          <p className="text-sm font-medium flex items-center gap-2">
                            <div className="w-2 h-2 bg-emerald-500 rounded-full" />
                            Google Authenticated
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-white/40 mb-1">Role</p>
                          <p className="text-sm font-medium capitalize">{userProfile?.role || 'User'}</p>
                        </div>
                        <div className="pt-4 border-t border-white/5">
                          <p className="text-[10px] text-white/20 leading-relaxed">
                            Your password is managed securely by Google. To change your password or security settings, please visit your Google Account settings.
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="glass rounded-[40px] p-10 border border-red-500/10">
                      <h3 className="text-xs uppercase tracking-widest text-red-500/40 font-bold mb-6 flex items-center gap-2">
                        <AlertCircle className="w-4 h-4" />
                        Danger Zone
                      </h3>
                      <div className="space-y-4">
                        <button 
                          onClick={handleLogout}
                          className="w-full py-3 bg-white/5 text-white/60 border border-white/10 rounded-xl text-xs font-bold hover:bg-white/10 transition-all flex items-center justify-center gap-2"
                        >
                          <LogOut className="w-3 h-3" />
                          Sign Out
                        </button>
                        <div className="pt-4 border-t border-white/5">
                          <p className="text-[10px] text-white/30 mb-4 leading-relaxed">
                            Deleting your account will permanently remove all your recipes, ingredients, and settings. This action cannot be undone.
                          </p>
                          <button
                            onClick={() => {
                              if (window.confirm("Are you absolutely sure you want to delete your account? This will permanently erase all your data.")) {
                                alert("Account deletion requested. Please contact support to complete this process.");
                              }
                            }}
                            className="w-full py-3 bg-red-500/10 text-red-500 border border-red-500/20 rounded-xl text-xs font-bold hover:bg-red-500 transition-all hover:text-white flex items-center justify-center gap-2"
                          >
                            <Trash2 className="w-3 h-3" />
                            Delete Account
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'recipes' && (
              <motion.div 
                key="recipes"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-8"
              >
                {/* Action Buttons */}
                <div className="flex justify-end items-center gap-4">
                  <div className="flex items-center gap-3 w-full md:w-auto">
                    <button 
                      onClick={handleExportTemplate}
                      className="flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-3 border border-white/10 rounded-xl text-sm font-medium hover:bg-white/5 transition-all"
                    >
                      <Download className="w-4 h-4" /> Template
                    </button>
                    <label className="flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-3 border border-white/10 rounded-xl text-sm font-medium hover:bg-white/5 transition-all cursor-pointer">
                      <Upload className="w-4 h-4" /> Import
                      <input 
                        type="file" 
                        accept=".csv" 
                        className="hidden" 
                        onChange={handleImport}
                      />
                    </label>
                    <button 
                      onClick={handleExport}
                      className="flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-3 border border-white/10 rounded-xl text-sm font-medium hover:bg-white/5 transition-all"
                    >
                      <FileText className="w-4 h-4" /> Export
                    </button>
                  </div>
                </div>

                {/* Table Section */}
                <div className="glass rounded-[32px] overflow-hidden border border-white/5">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-white/5 bg-white/5">
                          <th className="px-8 py-6 text-sm font-medium text-white/40">Name</th>
                          <th className="px-8 py-6 text-sm font-medium text-white/40">Selling Price</th>
                          <th className="px-8 py-6 text-sm font-medium text-white/40">Total Cost Bahan</th>
                          <th className="px-8 py-6 text-sm font-medium text-white/40">Total Serving</th>
                          <th className="px-8 py-6 text-sm font-medium text-white/40">HPP / Porsi</th>
                          <th className="px-8 py-6 text-sm font-medium text-white/40">HPP %</th>
                          <th className="px-8 py-6 text-sm font-medium text-white/40 w-20"></th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredRecipes.map((recipe) => (
                          <tr 
                            key={recipe.id} 
                            onClick={() => setSelectedRecipe(recipe)}
                            className="border-b border-white/5 hover:bg-white/5 transition-colors cursor-pointer group"
                          >
                            <td className="px-8 py-6 font-medium">{recipe.title}</td>
                            <td className="px-8 py-6">
                              <span className="text-emerald-400 font-medium">Rp {recipe.sellingPrice.toLocaleString()}</span>
                            </td>
                            <td className="px-8 py-6">
                              <span className="text-white font-medium">Rp {recipe.totalIngredientCost.toLocaleString()}</span>
                            </td>
                            <td className="px-8 py-6">
                              <span className="text-white font-medium">{recipe.servings} Pax</span>
                            </td>
                            <td className="px-8 py-6">
                              <span className="text-white font-medium">Rp {recipe.hppPerPortion.toLocaleString()}</span>
                            </td>
                            <td className="px-8 py-6">
                              <span className="text-yellow-400 font-bold bg-yellow-400/10 px-3 py-1 rounded-full border border-yellow-400/20">
                                {recipe.hppPercent.toFixed(2)}%
                              </span>
                            </td>
                            <td className="px-8 py-6 relative">
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveMenuId(activeMenuId === recipe.id ? null : recipe.id);
                                }}
                                className="p-2 hover:bg-white/10 rounded-lg transition-all"
                              >
                                <MoreHorizontal className="w-5 h-5 text-white/40" />
                              </button>
                              
                              <AnimatePresence>
                                {activeMenuId === recipe.id && (
                                  <>
                                    <div 
                                      className="fixed inset-0 z-[60]" 
                                      onClick={() => setActiveMenuId(null)} 
                                    />
                                    <motion.div
                                      initial={{ opacity: 0, scale: 0.95, y: -10 }}
                                      animate={{ opacity: 1, scale: 1, y: 0 }}
                                      exit={{ opacity: 0, scale: 0.95, y: -10 }}
                                      className="absolute right-8 top-16 w-48 bg-[#1a1a1a] border border-white/10 rounded-2xl shadow-2xl z-[70] overflow-hidden"
                                    >
                                      <button 
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setEditingRecipe(recipe);
                                          setActiveMenuId(null);
                                        }}
                                        className="w-full px-6 py-4 text-left text-sm font-medium hover:bg-white/5 flex items-center gap-3 transition-colors"
                                      >
                                        <Edit2 className="w-4 h-4 text-white/40" />
                                        Edit Recipe
                                      </button>
                                      <button 
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setRecipeToDelete(recipe);
                                          setActiveMenuId(null);
                                        }}
                                        className="w-full px-6 py-4 text-left text-sm font-medium hover:bg-white/5 text-red-400 flex items-center gap-3 transition-colors"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                        Delete Recipe
                                      </button>
                                    </motion.div>
                                  </>
                                )}
                              </AnimatePresence>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'suppliers' && (
              <motion.div 
                key="suppliers"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
              >
                {filteredSuppliers.map(supplier => (
                  <SupplierCard key={supplier.id} supplier={supplier} />
                ))}
              </motion.div>
            )}

            {activeTab === 'brands' && (
              <motion.div 
                key="brands"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
              >
                {filteredBrands.map(brand => (
                  <BrandCard 
                    key={brand.id} 
                    brand={brand} 
                    recipes={recipes.filter(r => r.brandId === brand.id)}
                    onEdit={() => setEditingBrand(brand)}
                    onDelete={() => setBrandToDelete(brand)}
                  />
                ))}
              </motion.div>
            )}

            {activeTab === 'ingredients' && (
              <motion.div 
                key="ingredients"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-8"
              >
                {/* Action Buttons */}
                <div className="flex justify-end items-center gap-4">
                  <div className="flex items-center gap-3 w-full md:w-auto">
                    <button 
                      onClick={handleExportTemplate}
                      className="flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-3 border border-white/10 rounded-xl text-sm font-medium hover:bg-white/5 transition-all"
                    >
                      <Download className="w-4 h-4" /> Template
                    </button>
                    <label className="flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-3 border border-white/10 rounded-xl text-sm font-medium hover:bg-white/5 transition-all cursor-pointer">
                      <Upload className="w-4 h-4" /> Import
                      <input 
                        type="file" 
                        accept=".csv" 
                        className="hidden" 
                        onChange={handleImport}
                      />
                    </label>
                    <button 
                      onClick={handleExport}
                      className="flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-3 border border-white/10 rounded-xl text-sm font-medium hover:bg-white/5 transition-all"
                    >
                      <FileText className="w-4 h-4" /> Export
                    </button>
                  </div>
                </div>

                {/* Table Section */}
                <div className="glass rounded-[32px] overflow-hidden border border-white/5">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-white/5 bg-white/5">
                          <th className="px-8 py-6 text-sm font-medium text-white/40">Name</th>
                          <th className="px-8 py-6 text-sm font-medium text-white/40">Purchase Price</th>
                          <th className="px-8 py-6 text-sm font-medium text-white/40">Konversi / Rasio</th>
                          <th className="px-8 py-6 text-sm font-medium text-white/40">Use Price</th>
                          <th className="px-8 py-6 text-sm font-medium text-white/40">Yield</th>
                          <th className="px-8 py-6 text-sm font-medium text-white/40">Supplier</th>
                          <th className="px-8 py-6 text-sm font-medium text-white/40 w-20"></th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredIngredients.map((ing) => (
                          <tr 
                            key={ing.id} 
                            className="border-b border-white/5 hover:bg-white/5 transition-colors group"
                          >
                            <td className="px-8 py-6 font-medium">{ing.name}</td>
                            <td className="px-8 py-6">
                              <span className="text-emerald-400 font-medium">Rp {ing.purchasePrice.toLocaleString()} / 1 {ing.purchaseUnit}</span>
                            </td>
                            <td className="px-8 py-6">
                              <span className="text-white/60">1 {ing.purchaseUnit} → {ing.conversionRatio} {ing.usageUnit}</span>
                            </td>
                            <td className="px-8 py-6">
                              <span className="text-yellow-500 font-medium">Rp {ing.usagePrice.toLocaleString()} / {ing.usageUnit}</span>
                            </td>
                            <td className="px-8 py-6 text-yellow-500 font-bold">{ing.yield}%</td>
                            <td className="px-8 py-6 text-white/40">
                              {suppliers.find(s => s.id === ing.supplierId)?.name || 'N/A'}
                            </td>
                            <td className="px-8 py-6 relative">
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveIngredientMenuId(activeIngredientMenuId === ing.id ? null : ing.id);
                                }}
                                className="p-2 hover:bg-white/10 rounded-lg transition-all"
                              >
                                <MoreHorizontal className="w-5 h-5 text-white/40" />
                              </button>
                              
                              <AnimatePresence>
                                {activeIngredientMenuId === ing.id && (
                                  <>
                                    <div 
                                      className="fixed inset-0 z-[60]" 
                                      onClick={() => setActiveIngredientMenuId(null)} 
                                    />
                                    <motion.div
                                      initial={{ opacity: 0, scale: 0.95, y: -10 }}
                                      animate={{ opacity: 1, scale: 1, y: 0 }}
                                      exit={{ opacity: 0, scale: 0.95, y: -10 }}
                                      className="absolute right-8 top-16 w-48 bg-[#1a1a1a] border border-white/10 rounded-2xl shadow-2xl z-[70] overflow-hidden"
                                    >
                                      <button 
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setEditingIngredient(ing);
                                          setActiveIngredientMenuId(null);
                                        }}
                                        className="w-full px-6 py-4 text-left text-sm font-medium hover:bg-white/5 flex items-center gap-3 transition-colors"
                                      >
                                        <Edit2 className="w-4 h-4 text-white/40" />
                                        Edit Ingredient
                                      </button>
                                      <button 
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setIngredientToDelete(ing);
                                          setActiveIngredientMenuId(null);
                                        }}
                                        className="w-full px-6 py-4 text-left text-sm font-medium hover:bg-white/5 text-red-400 flex items-center gap-3 transition-colors"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                        Delete Ingredient
                                      </button>
                                    </motion.div>
                                  </>
                                )}
                              </AnimatePresence>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Add Recipe Modal */}
      <AnimatePresence>
        {isAddingRecipe && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] flex items-center justify-center p-6 bg-black/90 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-[#0a0a0a] w-full max-w-2xl max-h-[90vh] rounded-[40px] overflow-y-auto border border-white/10 p-10 shadow-2xl custom-scrollbar"
            >
              <div className="flex justify-between items-center mb-8">
                <div className="flex items-center gap-4">
                  <h2 className="text-3xl font-light">New Recipe</h2>
                  <button 
                    type="button"
                    onClick={() => {
                      setIsAddingRecipe(false);
                      setActiveTab('ai-dashboard');
                    }}
                    className="flex items-center gap-2 px-3 py-1.5 bg-purple-500/10 border border-purple-500/20 rounded-full text-purple-400 text-[10px] font-bold uppercase tracking-widest hover:bg-purple-500/20 transition-all"
                  >
                    <Sparkles className="w-3 h-3" />
                    Generate with AI
                  </button>
                </div>
                <button onClick={() => setIsAddingRecipe(false)} className="text-white/40 hover:text-white">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleAddRecipe} className="space-y-6">
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-white/20">Title</label>
                    <input 
                      required
                      type="text" 
                      value={newRecipe.title}
                      onChange={e => setNewRecipe({...newRecipe, title: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-white/30"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-white/20">Brand</label>
                    <select 
                      value={newRecipe.brandId}
                      onChange={e => setNewRecipe({...newRecipe, brandId: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-white/30"
                    >
                      {brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-white/20">Description</label>
                  <textarea 
                    required
                    value={newRecipe.description}
                    onChange={e => setNewRecipe({...newRecipe, description: e.target.value})}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-white/30 h-24 resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-white/20">Servings</label>
                    <input 
                      type="number" 
                      value={newRecipe.servings}
                      onChange={e => setNewRecipe({...newRecipe, servings: parseInt(e.target.value)})}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-white/30"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-white/20">Selling Price</label>
                    <input 
                      type="number" 
                      value={newRecipe.sellingPrice || ''}
                      onChange={e => setNewRecipe({...newRecipe, sellingPrice: Number(e.target.value)})}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-white/30"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-white/20">HPP %</label>
                    <div className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white font-bold">
                      {newRecipe.hppPercent}%
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-white/20">Profit / Porsi</label>
                    <div className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-emerald-400 font-medium">
                      Rp {newRecipe.profitPerPortion?.toLocaleString()}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-white/20">HPP / Porsi</label>
                    <div className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white font-medium">
                      Rp {newRecipe.hppPerPortion?.toLocaleString()}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-white/20">Total Cost Bahan</label>
                    <div className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white font-medium">
                      Rp {newRecipe.totalIngredientCost?.toLocaleString()}
                    </div>
                  </div>
                </div>

                {/* Ingredients Section */}
                <div className="space-y-4 pt-4 border-t border-white/5">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-white/20">Ingredients</label>
                  
                  <div className="space-y-3">
                    {newRecipe.ingredients?.map((ing, idx) => {
                      const master = ingredientsList.find(mi => mi.name === ing.name);
                      const cost = master ? (Number(ing.amount) * master.usagePrice) : 0;
                      return (
                        <div key={idx} className="flex items-center justify-between bg-white/5 p-3 rounded-xl border border-white/5">
                          <div className="flex flex-col">
                            <span className="text-sm font-medium">{ing.name}</span>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="text-[10px] text-white/40">{ing.amount} {ing.unit}</span>
                              <span className="text-[10px] text-white/10">•</span>
                              <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/10">
                                Rp {cost.toLocaleString()}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button 
                              type="button"
                              onClick={() => {
                                setCurrentIngredient({ name: ing.name, amount: ing.amount, unit: ing.unit });
                                const updated = [...(newRecipe.ingredients || [])];
                                updated.splice(idx, 1);
                                setNewRecipe({...newRecipe, ingredients: updated});
                              }}
                              className="text-white/20 hover:text-white transition-colors"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button 
                              type="button"
                              onClick={() => {
                                const updated = [...(newRecipe.ingredients || [])];
                                updated.splice(idx, 1);
                                setNewRecipe({...newRecipe, ingredients: updated});
                              }}
                              className="text-white/20 hover:text-red-500 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-12 gap-3">
                    <div className="col-span-5">
                      <input 
                        type="text" 
                        list="common-ingredients"
                        placeholder="Name"
                        value={currentIngredient.name}
                        onChange={e => setCurrentIngredient({...currentIngredient, name: e.target.value})}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-white/30"
                      />
                      <datalist id="common-ingredients">
                        {ingredientsList.map(ing => <option key={ing.id} value={ing.name} />)}
                      </datalist>
                    </div>
                    <div className="col-span-3">
                      <input 
                        type="text" 
                        placeholder="Amt"
                        value={currentIngredient.amount}
                        onChange={e => setCurrentIngredient({...currentIngredient, amount: e.target.value})}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-white/30"
                      />
                    </div>
                    <div className="col-span-3">
                      <input 
                        type="text" 
                        list="common-units"
                        placeholder="Unit"
                        value={currentIngredient.unit}
                        onChange={e => setCurrentIngredient({...currentIngredient, unit: e.target.value})}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-white/30"
                      />
                      <datalist id="common-units">
                        {COMMON_UNITS.map(unit => <option key={unit} value={unit} />)}
                      </datalist>
                    </div>
                    <div className="col-span-1">
                      <button 
                        type="button"
                        onClick={() => {
                          if (currentIngredient.name) {
                            setNewRecipe({
                              ...newRecipe, 
                              ingredients: [...(newRecipe.ingredients || []), { ...currentIngredient, id: `i${Date.now()}` } as Ingredient]
                            });
                            setCurrentIngredient({ name: '', amount: '', unit: '' });
                          }
                        }}
                        className="w-full h-full bg-white/10 hover:bg-white/20 rounded-xl flex items-center justify-center transition-colors"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  {currentIngredient.name && (
                    <div className="flex justify-end pr-14">
                      <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-3 py-1.5 flex items-center gap-3">
                        <span className="text-[10px] uppercase tracking-widest text-emerald-500/60 font-bold">Calculation Preview</span>
                        <div className="h-3 w-[1px] bg-emerald-500/20" />
                        <span className="text-[11px] text-emerald-400 font-mono">
                          {currentIngredient.amount || 0} {currentIngredient.unit || 'unit'} × Rp {ingredientsList.find(mi => mi.name === currentIngredient.name)?.usagePrice.toLocaleString() || 0} = 
                          <span className="ml-2 font-bold text-white bg-emerald-500 px-2 py-0.5 rounded text-xs shadow-lg shadow-emerald-500/20">
                            Rp {((ingredientsList.find(mi => mi.name === currentIngredient.name)?.usagePrice || 0) * Number(currentIngredient.amount || 0)).toLocaleString()}
                          </span>
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Instructions Section */}
                <div className="space-y-4 pt-4 border-t border-white/5">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-white/20">Instructions</label>
                  
                  <div className="space-y-3">
                    <DndContext 
                      sensors={sensors}
                      collisionDetection={closestCenter}
                      onDragEnd={(e) => handleDragEnd(e, 'new')}
                    >
                      <SortableContext 
                        items={(newRecipe.instructions || []).map((_, i) => i.toString())}
                        strategy={verticalListSortingStrategy}
                      >
                        {newRecipe.instructions?.map((step, idx) => (
                          <SortableInstruction 
                            key={idx}
                            id={idx.toString()}
                            step={step}
                            idx={idx}
                            isEditing={editingInstructionIndex === idx}
                            editingValue={editingInstructionValue}
                            onEditChange={setEditingInstructionValue}
                            onEdit={() => {
                              setEditingInstructionIndex(idx);
                              setEditingInstructionValue(step);
                            }}
                            onEditSave={() => {
                              const updated = [...(newRecipe.instructions || [])];
                              updated[idx] = editingInstructionValue;
                              setNewRecipe({...newRecipe, instructions: updated});
                              setEditingInstructionIndex(null);
                            }}
                            onEditCancel={() => setEditingInstructionIndex(null)}
                            onDelete={() => {
                              const updated = [...(newRecipe.instructions || [])];
                              updated.splice(idx, 1);
                              setNewRecipe({...newRecipe, instructions: updated});
                            }}
                          />
                        ))}
                      </SortableContext>
                    </DndContext>
                  </div>

                  <div className="flex gap-3">
                    <input 
                      type="text" 
                      placeholder="Add a step..."
                      value={currentInstruction}
                      onChange={e => setCurrentInstruction(e.target.value)}
                      className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-white/30"
                    />
                    <button 
                      type="button"
                      onClick={() => {
                        if (currentInstruction) {
                          setNewRecipe({
                            ...newRecipe, 
                            instructions: [...(newRecipe.instructions || []), currentInstruction]
                          });
                          setCurrentInstruction('');
                        }
                      }}
                      className="w-12 bg-white/10 hover:bg-white/20 rounded-xl flex items-center justify-center transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Live Preview Section */}
                {newRecipe.title && (
                  <div className="mt-8 p-6 bg-emerald-500/5 border border-emerald-500/10 rounded-3xl animate-pulse-slow">
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-500/40 mb-2">Recipe Preview</p>
                        <h4 className="text-2xl font-light text-white mb-1">{newRecipe.title}</h4>
                        <p className="text-xs text-white/40 mb-3">{newRecipe.ingredients?.length || 0} Ingredients</p>
                        <div className="flex items-center gap-4">
                          <div className="px-3 py-1 bg-emerald-500/10 rounded-full border border-emerald-500/20">
                            <span className="text-xs text-emerald-400 font-medium">Rp {newRecipe.sellingPrice?.toLocaleString()}</span>
                          </div>
                          <div className="px-3 py-1 bg-white/10 rounded-full border border-white/20">
                            <span className="text-xs text-white font-bold">HPP {newRecipe.hppPercent}%</span>
                          </div>
                        </div>
                      </div>
                      <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center">
                        <Sparkles className="w-6 h-6 text-emerald-400" />
                      </div>
                    </div>
                  </div>
                )}

                <button 
                  type="submit"
                  className="w-full bg-white text-black py-4 rounded-2xl font-bold uppercase tracking-widest text-xs hover:bg-white/90 transition-all mt-4"
                >
                  Create Recipe
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Recipe Detail Modal */}
      <AnimatePresence>
        {selectedRecipe && (
          <RecipeModal 
            recipe={selectedRecipe} 
            brand={brands.find(b => b.id === selectedRecipe.brandId)}
            onClose={() => setSelectedRecipe(null)} 
          />
        )}
      </AnimatePresence>

      {/* Edit Recipe Modal */}
      <AnimatePresence>
        {editingRecipe && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] flex items-center justify-center p-6 bg-black/90 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-[#0a0a0a] w-full max-w-2xl max-h-[90vh] rounded-[40px] overflow-y-auto border border-white/10 p-10 shadow-2xl custom-scrollbar"
            >
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-3xl font-light">Edit Recipe</h2>
                <button onClick={() => setEditingRecipe(null)} className="text-white/40 hover:text-white">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleUpdateRecipe} className="space-y-6">
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-white/20">Title</label>
                    <input 
                      required
                      type="text" 
                      value={editingRecipe.title}
                      onChange={e => setEditingRecipe({...editingRecipe, title: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-white/30"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-white/20">Brand</label>
                    <select 
                      value={editingRecipe.brandId}
                      onChange={e => setEditingRecipe({...editingRecipe, brandId: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-white/30"
                    >
                      {brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-white/20">Description</label>
                  <textarea 
                    required
                    value={editingRecipe.description}
                    onChange={e => setEditingRecipe({...editingRecipe, description: e.target.value})}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-white/30 h-24 resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-white/20">Servings</label>
                    <input 
                      type="number" 
                      value={editingRecipe.servings}
                      onChange={e => setEditingRecipe({...editingRecipe, servings: parseInt(e.target.value)})}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-white/30"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-white/20">Selling Price</label>
                    <input 
                      type="number" 
                      value={editingRecipe.sellingPrice || ''}
                      onChange={e => setEditingRecipe({...editingRecipe, sellingPrice: Number(e.target.value)})}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-white/30"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-white/20">HPP %</label>
                    <div className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white font-bold">
                      {editingRecipe.hppPercent}%
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-white/20">Profit / Porsi</label>
                    <div className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-emerald-400 font-medium">
                      Rp {editingRecipe.profitPerPortion?.toLocaleString()}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-white/20">HPP / Porsi</label>
                    <div className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white font-medium">
                      Rp {editingRecipe.hppPerPortion?.toLocaleString()}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-white/20">Total Cost Bahan</label>
                    <div className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white font-medium">
                      Rp {editingRecipe.totalIngredientCost?.toLocaleString()}
                    </div>
                  </div>
                </div>

                  {/* Ingredients Section */}
                  <div className="space-y-4 pt-4 border-t border-white/5">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-white/20">Ingredients</label>
                    
                    <div className="space-y-3">
                      {editingRecipe.ingredients?.map((ing, idx) => {
                        const master = ingredientsList.find(mi => mi.name === ing.name);
                        const cost = master ? (Number(ing.amount) * master.usagePrice) : 0;
                        return (
                          <div key={idx} className="flex items-center justify-between bg-white/5 p-3 rounded-xl border border-white/5">
                            <div className="flex flex-col">
                              <span className="text-sm font-medium">{ing.name}</span>
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className="text-[10px] text-white/40">{ing.amount} {ing.unit}</span>
                                <span className="text-[10px] text-white/10">•</span>
                                <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/10">
                                  Rp {cost.toLocaleString()}
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <button 
                                type="button"
                                onClick={() => {
                                  setCurrentEditIngredient({ name: ing.name, amount: ing.amount, unit: ing.unit });
                                  const updated = [...(editingRecipe.ingredients || [])];
                                  updated.splice(idx, 1);
                                  setEditingRecipe({...editingRecipe, ingredients: updated});
                                }}
                                className="text-white/20 hover:text-white transition-colors"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button 
                                type="button"
                                onClick={() => {
                                  const updated = [...(editingRecipe.ingredients || [])];
                                  updated.splice(idx, 1);
                                  setEditingRecipe({...editingRecipe, ingredients: updated});
                                }}
                                className="text-white/20 hover:text-red-500 transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="grid grid-cols-12 gap-3">
                      <div className="col-span-5">
                        <input 
                          type="text" 
                          list="common-ingredients-edit"
                          placeholder="Name"
                          value={currentEditIngredient.name}
                          onChange={e => setCurrentEditIngredient({...currentEditIngredient, name: e.target.value})}
                          className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-white/30"
                        />
                        <datalist id="common-ingredients-edit">
                          {ingredientsList.map(ing => <option key={ing.id} value={ing.name} />)}
                        </datalist>
                      </div>
                      <div className="col-span-3">
                        <input 
                          type="text" 
                          placeholder="Amt"
                          value={currentEditIngredient.amount}
                          onChange={e => setCurrentEditIngredient({...currentEditIngredient, amount: e.target.value})}
                          className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-white/30"
                        />
                      </div>
                      <div className="col-span-3">
                        <input 
                          type="text" 
                          list="common-units-edit"
                          placeholder="Unit"
                          value={currentEditIngredient.unit}
                          onChange={e => setCurrentEditIngredient({...currentEditIngredient, unit: e.target.value})}
                          className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-white/30"
                        />
                        <datalist id="common-units-edit">
                          {COMMON_UNITS.map(unit => <option key={unit} value={unit} />)}
                        </datalist>
                      </div>
                      <div className="col-span-1">
                        <button 
                          type="button"
                          onClick={() => {
                            if (currentEditIngredient.name) {
                              setEditingRecipe({
                                ...editingRecipe, 
                                ingredients: [...(editingRecipe.ingredients || []), { ...currentEditIngredient, id: `i${Date.now()}` } as Ingredient]
                              });
                              setCurrentEditIngredient({ name: '', amount: '', unit: '' });
                            }
                          }}
                          className="w-full h-full bg-white/10 hover:bg-white/20 rounded-xl flex items-center justify-center transition-colors"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    {currentEditIngredient.name && (
                      <div className="flex justify-end pr-14">
                        <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-3 py-1.5 flex items-center gap-3">
                          <span className="text-[10px] uppercase tracking-widest text-emerald-500/60 font-bold">Calculation Preview</span>
                          <div className="h-3 w-[1px] bg-emerald-500/20" />
                          <span className="text-[11px] text-emerald-400 font-mono">
                            {currentEditIngredient.amount || 0} {currentEditIngredient.unit || 'unit'} × Rp {ingredientsList.find(mi => mi.name === currentEditIngredient.name)?.usagePrice.toLocaleString() || 0} = 
                            <span className="ml-2 font-bold text-white bg-emerald-500 px-2 py-0.5 rounded text-xs shadow-lg shadow-emerald-500/20">
                              Rp {((ingredientsList.find(mi => mi.name === currentEditIngredient.name)?.usagePrice || 0) * Number(currentEditIngredient.amount || 0)).toLocaleString()}
                            </span>
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                {/* Instructions Section */}
                <div className="space-y-4 pt-4 border-t border-white/5">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-white/20">Instructions</label>
                  
                  <div className="space-y-3">
                    <DndContext 
                      sensors={sensors}
                      collisionDetection={closestCenter}
                      onDragEnd={(e) => handleDragEnd(e, 'edit')}
                    >
                      <SortableContext 
                        items={(editingRecipe.instructions || []).map((_, i) => i.toString())}
                        strategy={verticalListSortingStrategy}
                      >
                        {editingRecipe.instructions?.map((step, idx) => (
                          <SortableInstruction 
                            key={idx}
                            id={idx.toString()}
                            step={step}
                            idx={idx}
                            isEditing={editingInstructionIndex === idx}
                            editingValue={editingInstructionValue}
                            onEditChange={setEditingInstructionValue}
                            onEdit={() => {
                              setEditingInstructionIndex(idx);
                              setEditingInstructionValue(step);
                            }}
                            onEditSave={() => {
                              const updated = [...(editingRecipe.instructions || [])];
                              updated[idx] = editingInstructionValue;
                              setEditingRecipe({...editingRecipe, instructions: updated});
                              setEditingInstructionIndex(null);
                            }}
                            onEditCancel={() => setEditingInstructionIndex(null)}
                            onDelete={() => {
                              const updated = [...(editingRecipe.instructions || [])];
                              updated.splice(idx, 1);
                              setEditingRecipe({...editingRecipe, instructions: updated});
                            }}
                          />
                        ))}
                      </SortableContext>
                    </DndContext>
                  </div>

                  <div className="flex gap-3">
                    <input 
                      type="text" 
                      placeholder="Add a step..."
                      value={currentEditInstruction}
                      onChange={e => setCurrentEditInstruction(e.target.value)}
                      className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-white/30"
                    />
                    <button 
                      type="button"
                      onClick={() => {
                        if (currentEditInstruction) {
                          setEditingRecipe({
                            ...editingRecipe, 
                            instructions: [...(editingRecipe.instructions || []), currentEditInstruction]
                          });
                          setCurrentEditInstruction('');
                        }
                      }}
                      className="w-12 bg-white/10 hover:bg-white/20 rounded-xl flex items-center justify-center transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Live Preview Section */}
                <div className="mt-8 p-6 bg-emerald-500/5 border border-emerald-500/10 rounded-3xl animate-pulse-slow">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-500/40 mb-2">Recipe Preview</p>
                      <h4 className="text-2xl font-light text-white mb-1">{editingRecipe.title}</h4>
                      <p className="text-xs text-white/40 mb-3">{editingRecipe.ingredients?.length || 0} Ingredients</p>
                      <div className="flex items-center gap-4">
                        <div className="px-3 py-1 bg-emerald-500/10 rounded-full border border-emerald-500/20">
                          <span className="text-xs text-emerald-400 font-medium">Rp {editingRecipe.sellingPrice?.toLocaleString()}</span>
                        </div>
                        <div className="px-3 py-1 bg-white/10 rounded-full border border-white/20">
                          <span className="text-xs text-white font-bold">HPP {editingRecipe.hppPercent}%</span>
                        </div>
                      </div>
                    </div>
                    <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center">
                      <Sparkles className="w-6 h-6 text-emerald-400" />
                    </div>
                  </div>
                </div>

                <button 
                  type="submit"
                  className="w-full bg-white text-black py-4 rounded-2xl font-bold uppercase tracking-widest text-xs hover:bg-white/90 transition-all mt-4"
                >
                  Update Recipe
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {recipeToDelete && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[120] flex items-center justify-center p-6 bg-black/90 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-[#0a0a0a] w-full max-md rounded-[32px] border border-white/10 p-8 shadow-2xl"
            >
              <div className="w-16 h-16 bg-red-500/10 rounded-2xl flex items-center justify-center mb-6">
                <Trash2 className="w-8 h-8 text-red-500" />
              </div>
              <h2 className="text-2xl font-medium mb-2">Delete Recipe?</h2>
              <p className="text-white/40 text-sm mb-8 leading-relaxed">
                Are you sure you want to delete <span className="text-white font-medium">"{recipeToDelete.title}"</span>? This action cannot be undone.
              </p>
              <div className="flex gap-4">
                <button 
                  onClick={() => setRecipeToDelete(null)}
                  className="flex-1 py-3 rounded-xl font-bold text-sm text-white/40 hover:text-white hover:bg-white/5 transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleDeleteRecipe}
                  className="flex-1 py-3 rounded-xl font-bold text-sm bg-red-500 text-white hover:bg-red-600 transition-all"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add Ingredient Modal */}
      <AnimatePresence>
        {isAddingIngredient && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] flex items-center justify-center p-6 bg-black/90 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-[#0a0a0a] w-full max-w-2xl max-h-[90vh] rounded-[40px] overflow-y-auto border border-white/10 p-10 shadow-2xl custom-scrollbar"
            >
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-3xl font-light">New Ingredient</h2>
                <button onClick={() => setIsAddingIngredient(false)} className="text-white/40 hover:text-white">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleAddIngredient} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-white/20">Name</label>
                  <input 
                    required
                    type="text" 
                    placeholder="e.g. AIR GALON ISI ULANG"
                    value={newMasterIngredient.name}
                    onChange={e => setNewMasterIngredient({...newMasterIngredient, name: e.target.value})}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-white/30"
                  />
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-white/20">Purchase Unit</label>
                    <input 
                      required
                      type="text" 
                      placeholder="e.g. Galon"
                      value={newMasterIngredient.purchaseUnit}
                      onChange={e => setNewMasterIngredient({...newMasterIngredient, purchaseUnit: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-white/30"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-white/20">Purchase Price</label>
                    <input 
                      required
                      type="number" 
                      placeholder="0"
                      value={newMasterIngredient.purchasePrice || ''}
                      onChange={e => setNewMasterIngredient({...newMasterIngredient, purchasePrice: Number(e.target.value)})}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-white/30"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-white/20">Usage Unit</label>
                    <input 
                      required
                      type="text" 
                      placeholder="e.g. Ml"
                      value={newMasterIngredient.usageUnit}
                      onChange={e => setNewMasterIngredient({...newMasterIngredient, usageUnit: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-white/30"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-white/20">Conversion Ratio</label>
                    <input 
                      required
                      type="number" 
                      placeholder="e.g. 18000"
                      value={newMasterIngredient.conversionRatio || ''}
                      onChange={e => setNewMasterIngredient({...newMasterIngredient, conversionRatio: Number(e.target.value)})}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-white/30"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-white/20">Yield (%)</label>
                    <input 
                      required
                      type="number" 
                      placeholder="100"
                      value={newMasterIngredient.yield || ''}
                      onChange={e => setNewMasterIngredient({...newMasterIngredient, yield: Number(e.target.value)})}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-white/30"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-white/20">Supplier</label>
                    <select 
                      value={newMasterIngredient.supplierId || ''}
                      onChange={e => setNewMasterIngredient({...newMasterIngredient, supplierId: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-white/30"
                    >
                      <option value="">N/A</option>
                      {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                  </div>
                </div>

                {/* Live Calculation */}
                <div className="p-6 bg-emerald-500/5 border border-emerald-500/10 rounded-3xl animate-pulse-slow">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-500/40 mb-1">Live Use Price Calculation</p>
                      <p className="text-3xl font-light text-emerald-500">
                        Rp {((newMasterIngredient.purchasePrice || 0) / (newMasterIngredient.conversionRatio || 1) / ((newMasterIngredient.yield || 100) / 100)).toLocaleString(undefined, { maximumFractionDigits: 2 })}
                        <span className="text-sm opacity-60 ml-2">/ {newMasterIngredient.usageUnit || 'unit'}</span>
                      </p>
                    </div>
                    <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center">
                      <Calculator className="w-6 h-6 text-emerald-500" />
                    </div>
                  </div>
                </div>

                <button 
                  type="submit"
                  className="w-full bg-white text-black py-4 rounded-2xl font-bold uppercase tracking-widest text-xs hover:bg-white/90 transition-all mt-4"
                >
                  Create Ingredient
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit Ingredient Modal */}
      <AnimatePresence>
        {editingIngredient && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] flex items-center justify-center p-6 bg-black/90 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-[#0a0a0a] w-full max-w-2xl max-h-[90vh] rounded-[40px] overflow-y-auto border border-white/10 p-10 shadow-2xl custom-scrollbar"
            >
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-3xl font-light">Edit Ingredient</h2>
                <button onClick={() => setEditingIngredient(null)} className="text-white/40 hover:text-white">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleUpdateIngredient} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-white/20">Name</label>
                  <input 
                    required
                    type="text" 
                    value={editingIngredient.name}
                    onChange={e => setEditingIngredient({...editingIngredient, name: e.target.value})}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-white/30"
                  />
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-white/20">Purchase Unit</label>
                    <input 
                      required
                      type="text" 
                      value={editingIngredient.purchaseUnit}
                      onChange={e => setEditingIngredient({...editingIngredient, purchaseUnit: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-white/30"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-white/20">Purchase Price</label>
                    <input 
                      required
                      type="number" 
                      value={editingIngredient.purchasePrice}
                      onChange={e => setEditingIngredient({...editingIngredient, purchasePrice: Number(e.target.value)})}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-white/30"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-white/20">Usage Unit</label>
                    <input 
                      required
                      type="text" 
                      value={editingIngredient.usageUnit}
                      onChange={e => setEditingIngredient({...editingIngredient, usageUnit: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-white/30"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-white/20">Conversion Ratio</label>
                    <input 
                      required
                      type="number" 
                      value={editingIngredient.conversionRatio}
                      onChange={e => setEditingIngredient({...editingIngredient, conversionRatio: Number(e.target.value)})}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-white/30"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-white/20">Yield (%)</label>
                    <input 
                      required
                      type="number" 
                      value={editingIngredient.yield}
                      onChange={e => setEditingIngredient({...editingIngredient, yield: Number(e.target.value)})}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-white/30"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-white/20">Supplier</label>
                    <select 
                      value={editingIngredient.supplierId || ''}
                      onChange={e => setEditingIngredient({...editingIngredient, supplierId: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-white/30"
                    >
                      <option value="">N/A</option>
                      {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                  </div>
                </div>

                {/* Live Calculation */}
                <div className="p-6 bg-emerald-500/5 border border-emerald-500/10 rounded-3xl animate-pulse-slow">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-500/40 mb-1">Live Use Price Calculation</p>
                      <p className="text-3xl font-light text-emerald-500">
                        Rp {((editingIngredient.purchasePrice || 0) / (editingIngredient.conversionRatio || 1) / ((editingIngredient.yield || 100) / 100)).toLocaleString(undefined, { maximumFractionDigits: 2 })}
                        <span className="text-sm opacity-60 ml-2">/ {editingIngredient.usageUnit || 'unit'}</span>
                      </p>
                    </div>
                    <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center">
                      <Calculator className="w-6 h-6 text-emerald-500" />
                    </div>
                  </div>
                </div>

                <button 
                  type="submit"
                  className="w-full bg-white text-black py-4 rounded-2xl font-bold uppercase tracking-widest text-xs hover:bg-white/90 transition-all mt-4"
                >
                  Update Ingredient
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Ingredient Confirmation Modal */}
      <AnimatePresence>
        {ingredientToDelete && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[120] flex items-center justify-center p-6 bg-black/90 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-[#0a0a0a] w-full max-w-md rounded-[32px] border border-white/10 p-8 shadow-2xl"
            >
              <div className="w-16 h-16 bg-red-500/10 rounded-2xl flex items-center justify-center mb-6">
                <Trash2 className="w-8 h-8 text-red-500" />
              </div>
              <h2 className="text-2xl font-medium mb-2">Delete Ingredient?</h2>
              <p className="text-white/40 text-sm mb-8 leading-relaxed">
                Are you sure you want to delete <span className="text-white font-medium">"{ingredientToDelete.name}"</span>? This action cannot be undone.
              </p>
              <div className="flex gap-4">
                <button 
                  onClick={() => setIngredientToDelete(null)}
                  className="flex-1 py-3 rounded-xl font-bold text-sm text-white/40 hover:text-white hover:bg-white/5 transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleDeleteIngredient}
                  className="flex-1 py-3 rounded-xl font-bold text-sm bg-red-500 text-white hover:bg-red-600 transition-all"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit Brand Modal */}
      <AnimatePresence>
        {editingBrand && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] flex items-center justify-center p-6 bg-black/90 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-[#0a0a0a] w-full max-w-2xl max-h-[90vh] rounded-[40px] overflow-y-auto border border-white/10 p-10 shadow-2xl custom-scrollbar"
            >
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-3xl font-light">Edit Brand</h2>
                <button onClick={() => setEditingBrand(null)} className="text-white/40 hover:text-white">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleUpdateBrand} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-white/20">Name</label>
                  <input 
                    required
                    type="text" 
                    value={editingBrand.name}
                    onChange={e => setEditingBrand({...editingBrand, name: e.target.value})}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-emerald-500/50 focus:bg-white/10 transition-all text-white placeholder:text-white/20"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-white/20">Description</label>
                  <textarea 
                    required
                    value={editingBrand.description}
                    onChange={e => setEditingBrand({...editingBrand, description: e.target.value})}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-emerald-500/50 focus:bg-white/10 transition-all text-white placeholder:text-white/20 h-32 resize-none"
                  />
                </div>

                <button 
                  type="submit"
                  className="w-full bg-white text-black py-4 rounded-2xl font-bold uppercase tracking-widest text-xs hover:bg-white/90 transition-all mt-4"
                >
                  Update Brand
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Brand Confirmation Modal */}
      <AnimatePresence>
        {brandToDelete && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[120] flex items-center justify-center p-6 bg-black/90 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-[#0a0a0a] w-full max-w-md rounded-[32px] border border-white/10 p-8 shadow-2xl"
            >
              <div className="w-16 h-16 bg-red-500/10 rounded-2xl flex items-center justify-center mb-6">
                <Trash2 className="w-8 h-8 text-red-500" />
              </div>
              <h2 className="text-2xl font-medium mb-2">Delete Brand?</h2>
              <p className="text-white/40 text-sm mb-8 leading-relaxed">
                Are you sure you want to delete <span className="text-white font-medium">"{brandToDelete.name}"</span>? This will remove the brand from the portfolio. Recipes associated with this brand will remain but will no longer be filtered by this brand.
              </p>
              <div className="flex gap-4">
                <button 
                  onClick={() => setBrandToDelete(null)}
                  className="flex-1 py-3 rounded-xl font-bold text-sm text-white/40 hover:text-white hover:bg-white/5 transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleDeleteBrand}
                  className="flex-1 py-3 rounded-xl font-bold text-sm bg-red-500 text-white hover:bg-red-600 transition-all"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Import Confirmation Modal */}
      <AnimatePresence>
        {showImportModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-black/90 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-[#0a0a0a] w-full max-w-md rounded-[40px] border border-white/10 p-10 shadow-2xl text-center"
            >
              <div className="w-20 h-20 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto mb-8 border border-emerald-500/20">
                <Upload className="w-10 h-10 text-emerald-500" />
              </div>
              <h2 className="text-3xl font-light mb-4">Import {importType === 'recipes' ? 'Recipes' : 'Ingredients'}</h2>
              <p className="text-white/40 mb-10 leading-relaxed">
                You are about to import <span className="text-white font-bold">{importData?.length}</span> items. 
                How would you like to handle the existing data?
              </p>
              
              <div className="grid grid-cols-1 gap-4">
                <button 
                  onClick={() => confirmImport('append')}
                  className="w-full py-4 bg-white/5 border border-white/10 rounded-2xl font-bold uppercase tracking-widest text-xs hover:bg-white/10 transition-all flex items-center justify-center gap-3"
                >
                  <Plus className="w-4 h-4" />
                  Additional Data (Append)
                </button>
                <button 
                  onClick={() => confirmImport('replace')}
                  className="w-full py-4 bg-red-500/10 text-red-500 border border-red-500/20 rounded-2xl font-bold uppercase tracking-widest text-xs hover:bg-red-500 transition-all hover:text-white flex items-center justify-center gap-3"
                >
                  <Trash2 className="w-4 h-4" />
                  Replace All Database
                </button>
                <button 
                  onClick={() => {
                    setShowImportModal(false);
                    setImportData(null);
                    setImportType(null);
                  }}
                  className="w-full py-4 text-white/40 hover:text-white transition-all text-xs font-bold uppercase tracking-widest mt-2"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function NavIcon({ icon, active, onClick, label, color }: { icon: React.ReactNode, active: boolean, onClick: () => void, label: string, color?: string }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "relative group flex items-center justify-center w-10 h-10 rounded-xl transition-all duration-500",
        active 
          ? (color ? `bg-white ${color} nav-glow scale-110` : "bg-emerald-500 text-black nav-glow scale-110") 
          : "text-white/20 hover:text-white hover:bg-white/5"
      )}
    >
      <div className="w-5 h-5 flex items-center justify-center">
        {icon}
      </div>
      <span className={cn(
        "absolute left-14 text-black text-[10px] font-bold uppercase tracking-widest px-3 py-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-all duration-300 translate-x-[-10px] group-hover:translate-x-0 pointer-events-none whitespace-nowrap shadow-xl",
        color ? "bg-white" : "bg-emerald-500"
      )}>
        {label}
      </span>
      {active && (
        <motion.div 
          layoutId="nav-active"
          className={cn(
            "absolute -right-4 w-1 h-8 rounded-full blur-[2px]",
            color ? "bg-white" : "bg-emerald-500"
          )}
        />
      )}
    </button>
  );
}

const SupplierCard: React.FC<{ supplier: Supplier }> = ({ supplier }) => {
  return (
    <div className="glass rounded-3xl p-8 glass-hover transition-all">
      <div className="flex justify-between items-start mb-6">
        <div className="w-12 h-12 bg-white/5 rounded-2xl flex items-center justify-center">
          <Truck className="text-white/60 w-6 h-6" />
        </div>
        <div className="flex items-center gap-1 text-yellow-500">
          <Star className="w-4 h-4 fill-current" />
          <span className="text-sm font-bold">{supplier.rating}</span>
        </div>
      </div>
      <h3 className="text-xl font-medium mb-1">{supplier.name}</h3>
      <p className="text-white/40 text-sm mb-6">{supplier.category}</p>
      
      <div className="space-y-3">
        <div className="flex items-center gap-3 text-sm text-white/60">
          <Mail className="w-4 h-4" />
          {supplier.email}
        </div>
        <div className="flex items-center gap-3 text-sm text-white/60">
          <Phone className="w-4 h-4" />
          {supplier.contact}
        </div>
      </div>
    </div>
  );
}

const BrandCard: React.FC<{ brand: Brand, recipes: Recipe[], onEdit: () => void, onDelete: () => void }> = ({ brand, recipes, onEdit, onDelete }) => {
  return (
    <div className="glass rounded-3xl p-8 glass-hover transition-all border-l-4 border-l-white group relative flex flex-col h-full">
      <div className="absolute top-6 right-6 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-all">
        <button 
          onClick={(e) => {
            e.stopPropagation();
            onEdit();
          }}
          className="p-2 bg-white/5 rounded-xl text-white/20 hover:text-white hover:bg-white/10 transition-all"
        >
          <Edit2 className="w-4 h-4" />
        </button>
        <button 
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          className="p-2 bg-white/5 rounded-xl text-white/20 hover:text-red-500 hover:bg-red-500/10 transition-all"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
      <div className="mb-6">
        <h3 className="text-2xl font-light mb-2">{brand.name}</h3>
        <p className="text-white/40 text-sm leading-relaxed line-clamp-2">
          {brand.description}
        </p>
      </div>

      <div className="flex-1">
        <h4 className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/20 mb-4">Menu Highlights</h4>
        <div className="space-y-3">
          {recipes.length > 0 ? (
            recipes.slice(0, 5).map(recipe => (
              <div key={recipe.id} className="bg-white/5 rounded-xl p-3 border border-white/5 group/item hover:bg-white/10 transition-all">
                <div className="flex justify-between items-start mb-1 gap-4">
                  <span className="text-sm font-medium text-white/80 line-clamp-1">{recipe.title}</span>
                  <span className="text-xs font-bold text-emerald-400 whitespace-nowrap">Rp {recipe.sellingPrice.toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[9px] uppercase tracking-widest text-white/20">HPP %</span>
                  <span className={cn(
                    "text-[10px] font-bold",
                    recipe.hppPercent > 40 ? "text-yellow-500" : "text-emerald-500"
                  )}>{recipe.hppPercent}%</span>
                </div>
              </div>
            ))
          ) : (
            <p className="text-xs text-white/10 italic">No recipes in this brand yet.</p>
          )}
          {recipes.length > 5 && (
            <p className="text-[10px] text-center text-white/20 mt-2 italic">+{recipes.length - 5} more recipes</p>
          )}
        </div>
      </div>

      <div className="mt-8 pt-6 border-t border-white/5 flex justify-between items-center">
        <span className="text-[10px] font-bold uppercase tracking-widest text-white/20">
          {recipes.length} Recipes Total
        </span>
        <ChevronRight className="w-4 h-4 text-white/20" />
      </div>
    </div>
  );
}

function RecipeModal({ recipe, brand, onClose }: { recipe: Recipe, brand?: Brand, onClose: () => void }) {
  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/90 backdrop-blur-sm"
    >
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-[#0a0a0a] w-full max-w-4xl max-h-[90vh] rounded-[40px] overflow-hidden border border-white/10 flex flex-col shadow-2xl"
      >
        <div className="flex justify-between items-center p-8 border-b border-white/5">
          <div className="flex items-center gap-3">
            <span className="text-[10px] font-bold uppercase tracking-widest px-3 py-1 bg-white/5 rounded-full text-white/60">
              {brand?.name}
            </span>
          </div>
          <button 
            onClick={onClose}
            className="w-10 h-10 bg-white/5 rounded-full flex items-center justify-center text-white/40 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-12 custom-scrollbar">
          <div className="mb-12">
            <h2 className="text-5xl font-light tracking-tight mb-6 text-gradient">{recipe.title}</h2>
            <p className="text-white/40 leading-relaxed text-lg">
              {recipe.description}
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-6 gap-8 mb-12 py-8 border-y border-white/5">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-white/20 mb-2">Selling Price</p>
              <p className="text-xl font-medium text-emerald-400">Rp {recipe.sellingPrice.toLocaleString()}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-white/20 mb-2">Total Cost Bahan</p>
              <p className="text-xl font-medium text-white">Rp {recipe.totalIngredientCost.toLocaleString()}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-white/20 mb-2">Total Serving</p>
              <p className="text-xl font-medium text-white">{recipe.servings} Pax</p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-white/20 mb-2">HPP / Porsi</p>
              <p className="text-xl font-medium text-white">Rp {recipe.hppPerPortion.toLocaleString()}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-white/20 mb-2">HPP %</p>
              <p className="text-xl font-bold text-yellow-400">{recipe.hppPercent}%</p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-white/20 mb-2">Profit / Porsi</p>
              <p className="text-xl font-medium text-white">Rp {recipe.profitPerPortion.toLocaleString()}</p>
            </div>
          </div>

          <div className="space-y-12">
            <section>
              <h4 className="text-[10px] font-bold uppercase tracking-widest text-white/20 mb-6">Ingredients</h4>
              <ul className="space-y-4">
                {recipe.ingredients.map((ing) => (
                  <li key={ing.id} className="flex justify-between items-center py-3 border-b border-white/5">
                    <span className="text-white/80">{ing.name}</span>
                    <span className="font-mono text-white/40">{ing.amount} {ing.unit}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h4 className="text-[10px] font-bold uppercase tracking-widest text-white/20 mb-6">Instructions</h4>
              <div className="space-y-8">
                {recipe.instructions.map((step, idx) => (
                  <div key={idx} className="flex gap-6">
                    <span className="font-mono text-white/20 text-2xl">{String(idx + 1).padStart(2, '0')}</span>
                    <p className="text-white/60 leading-relaxed pt-1">{step}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
