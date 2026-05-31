"use client";
import { useState } from "react";
import { supabase } from "../lib/supabase";
import { useEffect } from "react";

const EMOJIS: Record<string, string> = {"Blusas":"👚","Pantalones":"👖","Vestidos":"👗","Accesorios":"💍","Abrigos":"🧥","Zapatos":"👠"};
const CATS = ["Todas","Blusas","Pantalones","Vestidos","Accesorios","Abrigos","Zapatos"];
const WA_NUMBER = "51999999999"; // 👈 Cambia este número por el de tu mamá

// ✅ Los tipos van FUERA del componente, arriba de todo
type Producto = {
  id: number;
  name: string;
  category: string;
  price: number;
  stock: number;
  description: string;
  emoji: string;
};

type Form = {
  name: string;
  category: string;
  price: number | string;
  stock: number | string;
  description: string;
  emoji: string;
};

// ✅ nextId va fuera del componente para que no se reinicie en cada render
let nextId = 10;

const initialProducts: Producto[] = [
  {id:1,name:"Blusa Floral Primavera",category:"Blusas",price:89,stock:14,description:"Blusa ligera con estampado floral, tela de algodón premium.",emoji:"👚"},
  {id:2,name:"Pantalón Palazzo Negro",category:"Pantalones",price:129,stock:7,description:"Corte holgado y elegante, ideal para cualquier ocasión.",emoji:"👖"},
  {id:3,name:"Vestido Midi Terracota",category:"Vestidos",price:159,stock:3,description:"Vestido a media pierna en tono terracota, muy versátil.",emoji:"👗"},
  {id:4,name:"Bolso Trenzado Beige",category:"Accesorios",price:79,stock:0,description:"Bolso artesanal trenzado, perfecto para salidas diurnas.",emoji:"💍"},
  {id:5,name:"Abrigo Camel Largo",category:"Abrigos",price:249,stock:5,description:"Abrigo de paño en tono camel, corte clásico y atemporal.",emoji:"🧥"},
];

export default function Home() {
  const [view, setView] = useState("store");
  const [products, setProducts] = useState<Producto[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [cat, setCat] = useState("Todas");
  const [modal, setModal] = useState(false);
  // ✅ editing puede ser número o null, hay que decírselo a TypeScript
  const [editing, setEditing] = useState<number | null>(null);
  // ✅ le decimos que form es de tipo Form
  const [form, setForm] = useState<Form>({name:"",category:"Blusas",price:"",stock:"",description:"",emoji:"👚"});
  
  useEffect(() => {
  const fetchProducts = async () => {
    console.log("URL:", process.env.NEXT_PUBLIC_SUPABASE_URL);
    console.log("KEY:", process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
    const { data, error } = await supabase
      .from("productos")
      .select("*");
  if (error) console.error("Error Supabase:", JSON.stringify(error));    else setProducts(data || []);
    setLoading(false);
  };
  fetchProducts();
  }, []);

  const filtered = products.filter((p: Producto) => {
    const matchCat = cat === "Todas" || p.category === cat;
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  const openAdd = () => {
    setEditing(null);
    setForm({name:"",category:"Blusas",price:"",stock:"",description:"",emoji:"👚"});
    setModal(true);
  };

  // ✅ p tiene tipo Producto
  const openEdit = (p: Producto) => {
    setEditing(p.id);
    setForm({name:p.name,category:p.category,price:p.price,stock:p.stock,description:p.description,emoji:p.emoji});
    setModal(true);
  };

  const saveProduct = async () => {
  if (!form.name || !form.price) return;
  if (editing) {
    // Editar prenda existente
    const { error } = await supabase
      .from("productos")
      .update({
        name: form.name,
        category: form.category,
        price: Number(form.price),
        stock: Number(form.stock),
        description: form.description,
        emoji: form.emoji,
      })
      .eq("id", editing);
    if (error) console.error(error);
    else setProducts(ps => ps.map(p => p.id === editing ? {...p, ...form, price: Number(form.price), stock: Number(form.stock)} : p));
  } else {
    // Agregar prenda nueva
    const { data, error } = await supabase
      .from("productos")
      .insert([{
        name: form.name,
        category: form.category,
        price: Number(form.price),
        stock: Number(form.stock),
        description: form.description,
        emoji: form.emoji,
      }])
      .select();
    if (error) console.error(error);
    else setProducts(ps => [...ps, data[0]]);
  }
  setModal(false);
};

  // ✅ id tiene tipo number, delta también
const deleteProduct = async (id: number) => {
  const { error } = await supabase
    .from("productos")
    .delete()
    .eq("id", id);
  if (error) console.error(error);
  else setProducts(ps => ps.filter(p => p.id !== id));
};  

const changeStock = async (id: number, delta: number) => {
  const product = products.find(p => p.id === id);
  if (!product) return;
  const newStock = Math.max(0, product.stock + delta);
  const { error } = await supabase
    .from("productos")
    .update({ stock: newStock })
    .eq("id", id);
  if (error) console.error(error);
  else setProducts(ps => ps.map(p => p.id === id ? {...p, stock: newStock} : p));
};
  // ✅ p tiene tipo Producto
  const waLink = (p: Producto) => {
    const msg = encodeURIComponent(`Hola! Me interesa: *${p.name}* (S/ ${p.price}). ¿Está disponible?`);
    return `https://wa.me/${WA_NUMBER}?text=${msg}`;
  };

  return (
    <div className="min-h-screen bg-stone-50 font-sans">
      {/* NAV */}
      <nav className="flex items-center justify-between px-6 py-4 bg-white border-b border-stone-200 shadow-sm">
        <h1 className="text-2xl font-bold text-stone-800">Mode<span className="text-orange-500">.</span></h1>
        <div className="flex gap-2">
          <button onClick={()=>setView("store")} className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${view==="store"?"bg-orange-500 text-white":"text-stone-500 hover:text-orange-500"}`}>🛍 Tienda</button>
          <button onClick={()=>setView("admin")} className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${view==="admin"?"bg-orange-500 text-white":"text-stone-500 hover:text-orange-500"}`}>⚙️ Admin</button>
        </div>
      </nav>

      <div className="max-w-5xl mx-auto px-4 py-8">

        {/* TIENDA */}
        {view === "store" && (
          <>
            <input className="w-full mb-4 px-4 py-3 rounded-xl border border-stone-200 bg-white outline-none focus:border-orange-400 text-sm" placeholder="🔍 Buscar prendas..." value={search} onChange={e=>setSearch(e.target.value)}/>
            <div className="flex gap-2 flex-wrap mb-6">
              {CATS.map(c=><button key={c} onClick={()=>setCat(c)} className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-all ${cat===c?"bg-orange-500 text-white border-orange-500":"bg-white text-stone-500 border-stone-200 hover:border-orange-400"}`}>{c}</button>)}
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {filtered.map((p: Producto)=>(
                <div key={p.id} className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                  <div className="h-40 bg-stone-100 flex items-center justify-center text-5xl relative">
                    {p.emoji}
                    <span className={`absolute top-2 right-2 text-xs px-2 py-0.5 rounded-full font-medium ${p.stock===0?"bg-red-100 text-red-500":p.stock<5?"bg-orange-100 text-orange-500":"bg-green-100 text-green-600"}`}>
                      {p.stock===0?"Agotado":p.stock<5?"Poco stock":"Disponible"}
                    </span>
                  </div>
                  <div className="p-3">
                    <p className="text-xs text-stone-400 uppercase tracking-wide mb-1">{p.category}</p>
                    <p className="font-semibold text-stone-800 text-sm mb-1 leading-tight">{p.name}</p>
                    <p className="text-xs text-stone-400 mb-3 line-clamp-2">{p.description}</p>
                    <div className="flex items-center justify-between">
                      <span className="text-orange-500 font-bold">S/ {p.price}</span>
                      {p.stock > 0
                        ? <a href={waLink(p)} target="_blank" rel="noreferrer" className="flex items-center gap-1 bg-green-500 hover:bg-green-600 text-white text-xs px-3 py-1.5 rounded-lg transition-colors">💬 WA</a>
                        : <span className="text-xs text-red-400 font-medium">Agotado</span>
                      }
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* ADMIN */}
        {view === "admin" && (
          <>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-stone-800">Gestión de prendas</h2>
              <button onClick={openAdd} className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors">+ Agregar prenda</button>
            </div>
            <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-stone-50 text-stone-400 text-xs uppercase tracking-wide">
                  <tr>
                    <th className="text-left px-4 py-3">Prenda</th>
                    <th className="text-left px-4 py-3">Precio</th>
                    <th className="text-left px-4 py-3">Stock</th>
                    <th className="text-left px-4 py-3">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p: Producto)=>(
                    <tr key={p.id} className="border-t border-stone-100 hover:bg-stone-50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <span className="text-2xl">{p.emoji}</span>
                          <div>
                            <p className="font-medium text-stone-800">{p.name}</p>
                            <p className="text-xs text-stone-400">{p.category}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-orange-500 font-bold">S/ {p.price}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <button onClick={()=>changeStock(p.id,-1)} className="w-6 h-6 rounded border border-stone-200 hover:border-orange-400 text-stone-500 hover:text-orange-500 flex items-center justify-center transition-colors">−</button>
                          <span className="font-medium w-6 text-center">{p.stock}</span>
                          <button onClick={()=>changeStock(p.id,1)} className="w-6 h-6 rounded border border-stone-200 hover:border-orange-400 text-stone-500 hover:text-orange-500 flex items-center justify-center transition-colors">+</button>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-2">
                          <button onClick={()=>openEdit(p)} className="text-xs px-3 py-1 rounded-lg border border-stone-200 hover:border-orange-400 hover:text-orange-500 transition-colors">✏️ Editar</button>
                          <button onClick={()=>deleteProduct(p.id)} className="text-xs px-3 py-1 rounded-lg border border-red-100 text-red-400 hover:bg-red-50 transition-colors">🗑</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* MODAL */}
      {modal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={e=>{if(e.target===e.currentTarget)setModal(false)}}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl">
            <h3 className="text-lg font-bold text-stone-800 mb-4">{editing?"Editar prenda":"Nueva prenda"}</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="text-xs text-stone-400 uppercase tracking-wide">Nombre</label>
                <input className="w-full mt-1 px-3 py-2 border border-stone-200 rounded-lg text-sm outline-none focus:border-orange-400" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Ej: Blusa Floral"/>
              </div>
              <div>
                <label className="text-xs text-stone-400 uppercase tracking-wide">Categoría</label>
                <select aria-label="Categoría" className="w-full mt-1 px-3 py-2 border border-stone-200 rounded-lg text-sm outline-none focus:border-orange-400 bg-white" value={form.category} onChange={e=>setForm({...form,category:e.target.value,emoji:EMOJIS[e.target.value]||"👗"})}>
                  {["Blusas","Pantalones","Vestidos","Accesorios","Abrigos","Zapatos"].map(c=><option key={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-stone-400 uppercase tracking-wide">Ícono</label>
                <select aria-label="Ícono" className="w-full mt-1 px-3 py-2 border border-stone-200 rounded-lg text-sm outline-none focus:border-orange-400 bg-white" value={form.emoji} onChange={e=>setForm({...form,emoji:e.target.value})}>
                  {["👚","👖","👗","💍","🧥","👠","👜","🧣"].map(em=><option key={em} value={em}>{em}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-stone-400 uppercase tracking-wide">Precio (S/)</label>
                <input type="number" className="w-full mt-1 px-3 py-2 border border-stone-200 rounded-lg text-sm outline-none focus:border-orange-400" value={form.price} onChange={e=>setForm({...form,price:e.target.value})} placeholder="99"/>
              </div>
              <div>
                <label className="text-xs text-stone-400 uppercase tracking-wide">Stock</label>
                <input type="number" className="w-full mt-1 px-3 py-2 border border-stone-200 rounded-lg text-sm outline-none focus:border-orange-400" value={form.stock} onChange={e=>setForm({...form,stock:e.target.value})} placeholder="10"/>
              </div>
              <div className="col-span-2">
                <label className="text-xs text-stone-400 uppercase tracking-wide">Descripción</label>
                <textarea className="w-full mt-1 px-3 py-2 border border-stone-200 rounded-lg text-sm outline-none focus:border-orange-400 resize-none" rows={3} value={form.description} onChange={e=>setForm({...form,description:e.target.value})} placeholder="Describe la prenda..."/>
              </div>
            </div>
            <div className="flex gap-2 justify-end mt-4">
              <button onClick={()=>setModal(false)} className="px-4 py-2 rounded-lg border border-stone-200 text-sm text-stone-500">Cancelar</button>
              <button onClick={saveProduct} className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-sm font-medium transition-colors">{editing?"Guardar":"Agregar"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}