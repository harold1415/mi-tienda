"use client";
import { useState, useEffect, useRef } from "react";
import { supabase } from "../../lib/supabase";
import { signIn, signOut, getUser } from "../../lib/auth";

type Producto = {
  id: number;
  name: string;
  genero: string;
  subcategoria: string;
  price: number;
  stock: number;
  description: string;
  emoji: string;
  image_url: string | null;
  tallas: string[];
  colores: string[];
  es_nuevo: boolean;
};

type Banner = {
  id: number;
  imagen_url: string | null;
  titulo: string | null;
  subtitulo: string | null;
  enlace: string | null;
  posicion: string;
  activo: boolean;
  orden: number;
};

type ProductoImagen = {
  id: number;
  producto_id: number;
  image_url: string;
  orden: number;
};

type Config = {
  id: number;
  nombre: string;
  whatsapp: string;
  ciudad: string;
  descripcion: string;
  logo_url: string | null;
};

type Form = {
  name: string;
  genero: string;
  subcategoria: string;
  price: number | string;
  stock: number | string;
  description: string;
  emoji: string;
  image_url: string | null;
  tallas: string[];
  colores: string[];
  es_nuevo: boolean;
};

const SUBCATS: Record<string, string[]> = {
  mujer: ["Vestidos", "Blusas/Camisas", "Casacas"],
  hombre: ["Camisas", "Polos", "Casacas", "Pantalones", "Bermudas/Shorts", "Chalecos"],
  accesorio: ["Billeteras", "Monederos", "Correas"],
};
const COLORS = {
  black: "#222222",
  cream: "#FAF7F2",
  white: "#FFFFFF",
  wood: "#B08968",
  woodDark: "#8C6A4A",
  border: "#DDD4C8",
  text: "#333333",
};

const TALLAS_OPTS = ["XS", "S", "M", "L", "XL", "XXL", "Única"];
const COLORES_OPTS = ["Negro", "Blanco", "Beige", "Azul", "Rojo", "Verde", "Rosa", "Gris", "Marrón", "Lila"];

async function compressImage(file: File, maxWidth = 800, quality = 0.8): Promise<File> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let w = img.width, h = img.height;
        if (w > maxWidth) { h = Math.round((h * maxWidth) / w); w = maxWidth; }
        canvas.width = w; canvas.height = h;
        canvas.getContext("2d")?.drawImage(img, 0, 0, w, h);
        canvas.toBlob((blob) => {
          if (blob) resolve(new File([blob], file.name.replace(/\.[^.]+$/, ".webp"), { type: "image/webp" }));
          else resolve(file);
        }, "image/webp", quality);
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export default function Admin() {
  const [user, setUser] = useState<any>(null);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [tab, setTab] = useState<"productos" | "banners" | "config">("productos");
  const [products, setProducts] = useState<Producto[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [config, setConfig] = useState<Config | null>(null);
  const [configForm, setConfigForm] = useState<Partial<Config>>({});
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  const [form, setForm] = useState<Form>({ name: "", genero: "", subcategoria: "", price: "", stock: "", description: "", emoji: "👗", image_url: null, tallas: [], colores: [], es_nuevo: false });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [extraImages, setExtraImages] = useState<File[]>([]);
  const [extraPreviews, setExtraPreviews] = useState<string[]>([]);
  const [existingImages, setExistingImages] = useState<ProductoImagen[]>([]);
  const [uploading, setUploading] = useState(false);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [savingConfig, setSavingConfig] = useState(false);
  const [formError, setFormError] = useState("");
  const [bannerModal, setBannerModal] = useState(false);
  const [editingBanner, setEditingBanner] = useState<Banner | null>(null);
  const [bannerForm, setBannerForm] = useState({ titulo: "", subtitulo: "", enlace: "", orden: 1, activo: true });
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [bannerPreview, setBannerPreview] = useState<string | null>(null);
  const [savingBanner, setSavingBanner] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const extraFileRef = useRef<HTMLInputElement>(null);
  const logoRef = useRef<HTMLInputElement>(null);
  const bannerFileRef = useRef<HTMLInputElement>(null);

  useEffect(() => { checkUser(); }, []);

  async function checkUser() {
    const u = await getUser();
    setUser(u);
    if (u) fetchAll();
    else setLoading(false);
  }

  async function fetchAll() {
    setLoading(true);
    const [{ data: prods }, { data: conf }, { data: bans }] = await Promise.all([
      supabase.from("productos").select("*").order("es_nuevo", { ascending: false }).order("id"),
      supabase.from("config").select("*").eq("id", 1).single(),
      supabase.from("banners").select("*").order("orden"),
    ]);
    if (prods) setProducts(prods);
    if (conf) { setConfig(conf); setConfigForm(conf); }
    if (bans) setBanners(bans);
    setLoading(false);
  }

  async function handleLogin() {
    setLoginError("");
    const { error } = await signIn(loginEmail, loginPassword);
    if (error) { setLoginError("Correo o contraseña incorrectos"); return; }
    const u = await getUser();
    setUser(u);
    fetchAll();
  }

  async function handleLogout() {
    await signOut();
    setUser(null);
  }

  async function uploadImage(file: File, bucket: string): Promise<string | null> {
    const compressed = await compressImage(file);
    const fileName = `${Date.now()}_${Math.random().toString(36).slice(2)}.webp`;
    const { error } = await supabase.storage.from(bucket).upload(fileName, compressed, { upsert: true });
    if (error) { console.error(error); return null; }
    const { data } = supabase.storage.from(bucket).getPublicUrl(fileName);
    return data.publicUrl;
  }

  // ── BANNERS ────────────────────────────────────────
  function openBannerEdit(b: Banner) {
    setEditingBanner(b);
    setBannerForm({ titulo: b.titulo || "", subtitulo: b.subtitulo || "", enlace: b.enlace || "", orden: b.orden, activo: b.activo });
    setBannerFile(null);
    setBannerPreview(b.imagen_url || null);
    setBannerModal(true);
  }

  async function saveBanner() {
    if (!editingBanner) return;
    setSavingBanner(true);
    let imageUrl = editingBanner.imagen_url;
    if (bannerFile) imageUrl = await uploadImage(bannerFile, "productos");
    await supabase.from("banners").update({ ...bannerForm, imagen_url: imageUrl }).eq("id", editingBanner.id);
    await fetchAll();
    setSavingBanner(false);
    setBannerModal(false);
  }

  async function toggleBanner(b: Banner) {
    await supabase.from("banners").update({ activo: !b.activo }).eq("id", b.id);
    setBanners(bs => bs.map(x => x.id === b.id ? { ...x, activo: !x.activo } : x));
  }

  // ── PRODUCTOS ──────────────────────────────────────
  function openAdd() {
    setEditing(null);
    setForm({ name: "", genero: "", subcategoria: "", price: "", stock: "", description: "", emoji: "👗", image_url: null, tallas: [], colores: [], es_nuevo: false });
    setImageFile(null); setImagePreview(null);
    setExtraImages([]); setExtraPreviews([]);
    setExistingImages([]);
    setFormError("");
    setModal(true);
  }

  async function openEdit(p: Producto) {
    setEditing(p.id);
    setForm({ name: p.name, genero: p.genero, subcategoria: p.subcategoria, price: p.price, stock: p.stock, description: p.description, emoji: p.emoji, image_url: p.image_url, tallas: p.tallas || [], colores: p.colores || [], es_nuevo: p.es_nuevo });
    setImageFile(null); setImagePreview(p.image_url || null);
    setExtraImages([]); setExtraPreviews([]);
    setFormError("");
    const { data } = await supabase.from("producto_imagenes").select("*").eq("producto_id", p.id).order("orden");
    setExistingImages(data || []);
    setModal(true);
  }

  async function saveProduct() {
    setFormError("");
    if (!form.name) { setFormError("El nombre es obligatorio"); return; }
    if (!form.genero) { setFormError("Debes seleccionar el género"); return; }
    if (!form.subcategoria) { setFormError("Debes seleccionar la subcategoría"); return; }
    if (!form.price) { setFormError("El precio es obligatorio"); return; }
    setUploading(true);
    let imageUrl = form.image_url;
    if (imageFile) imageUrl = await uploadImage(imageFile, "productos");
    const payload = { name: form.name, genero: form.genero, subcategoria: form.subcategoria, price: Number(form.price), stock: Number(form.stock), description: form.description, emoji: form.emoji, image_url: imageUrl, tallas: form.tallas, colores: form.colores, es_nuevo: form.es_nuevo };
    let productId = editing;
    if (editing) {
      await supabase.from("productos").update(payload).eq("id", editing);
    } else {
      const { data } = await supabase.from("productos").insert([payload]).select();
      productId = data?.[0]?.id;
    }
    if (productId && extraImages.length > 0) {
      const existingCount = existingImages.length;
      for (let i = 0; i < extraImages.length; i++) {
        const url = await uploadImage(extraImages[i], "productos");
        if (url) await supabase.from("producto_imagenes").insert([{ producto_id: productId, image_url: url, orden: existingCount + i }]);
      }
    }
    await fetchAll();
    setUploading(false);
    setModal(false);
  }

  async function deleteExistingImage(img: ProductoImagen) {
    await supabase.from("producto_imagenes").delete().eq("id", img.id);
    setExistingImages(prev => prev.filter(i => i.id !== img.id));
  }

  async function deleteProduct(id: number) {
    if (!confirm("¿Eliminar esta prenda?")) return;
    await supabase.from("productos").delete().eq("id", id);
    setProducts(ps => ps.filter(p => p.id !== id));
  }

  async function changeStock(id: number, delta: number) {
    const product = products.find(p => p.id === id);
    if (!product) return;
    const newStock = Math.max(0, product.stock + delta);
    await supabase.from("productos").update({ stock: newStock }).eq("id", id);
    setProducts(ps => ps.map(p => p.id === id ? { ...p, stock: newStock } : p));
  }

  async function toggleNuevo(p: Producto) {
    await supabase.from("productos").update({ es_nuevo: !p.es_nuevo }).eq("id", p.id);
    setProducts(ps => ps.map(x => x.id === p.id ? { ...x, es_nuevo: !x.es_nuevo } : x));
  }

  async function saveConfig() {
    setSavingConfig(true);
    let logoUrl = configForm.logo_url;
    if (logoFile) logoUrl = await uploadImage(logoFile, "config");
    await supabase.from("config").update({ ...configForm, logo_url: logoUrl }).eq("id", 1);
    await fetchAll();
    setSavingConfig(false);
    alert("¡Configuración guardada!");
  }

  function toggleTalla(t: string) { setForm(f => ({ ...f, tallas: f.tallas.includes(t) ? f.tallas.filter(x => x !== t) : [...f.tallas, t] })); }
  function toggleColor(c: string) { setForm(f => ({ ...f, colores: f.colores.includes(c) ? f.colores.filter(x => x !== c) : [...f.colores, c] })); }

  const S = {
    label: {
      display: "block",
      fontSize: "13px",
      fontWeight: 600,
      letterSpacing: "1px",
      textTransform: "uppercase",
      color: "#555",
      marginBottom: "8px"
    } as React.CSSProperties,

    input: {
      width: "100%",
      padding: "12px 14px",
      border: "1px solid #DDD4C8",
      borderRadius: "8px",
      fontFamily: "inherit",
      fontSize: "15px",
      outline: "none",
      background: "#fff",
      color: "#222"
    } as React.CSSProperties,

    btnPrimary: {
      padding: "12px 24px",
      background: "#222222",
      color: "#fff",
      border: "none",
      borderRadius: "8px",
      fontFamily: "inherit",
      fontSize: "12px",
      fontWeight: 700,
      letterSpacing: "1px",
      textTransform: "uppercase",
      cursor: "pointer"
    } as React.CSSProperties,

    btnExit: {
      padding: "12px 24px",
      background: "#222222",
      color: "#fff",
      border: "none",
      borderRadius: "8px",
      fontFamily: "inherit",
      fontSize: "12px",
      fontWeight: 700,
      letterSpacing: "1px",
      textTransform: "uppercase",
      cursor: "pointer"
    } as React.CSSProperties,

    btnSecondary: {
      padding: "12px 20px",
      background: "#B08968",
      color: "#fff",
      border: "none",
      borderRadius: "8px",
      fontFamily: "inherit",
      fontSize: "12px",
      fontWeight: 600,
      letterSpacing: "1px",
      textTransform: "uppercase",
      cursor: "pointer"
    } as React.CSSProperties,
  };

  if (!user) return (
    <div style={{ fontFamily: "'Barlow', sans-serif", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#F7F6F4" }}>
      <div style={{ width: "100%", maxWidth: "380px", background: "#fff", border: "1px solid #DCDCDC", padding: "40px 32px" }}>
        <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: "22px", letterSpacing: "4px", marginBottom: "4px" }}>L'MODAS</div>
        <h2 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: "28px", letterSpacing: "2px", marginBottom: "28px", color: "#888" }}>Panel Admin</h2>
        {loginError && <div style={{ background: "#FFF5F5", border: "1px solid #FFCCCC", color: "#AA2222", padding: "10px 14px", fontSize: "13px", marginBottom: "16px" }}>{loginError}</div>}
        <div style={{ marginBottom: "14px" }}>
          <label style={S.label}>Correo</label>
          <input value={loginEmail} onChange={e => setLoginEmail(e.target.value)} type="email" placeholder="tu@correo.com" style={S.input} />
        </div>
        <div style={{ marginBottom: "24px" }}>
          <label style={S.label}>Contraseña</label>
          <input value={loginPassword} onChange={e => setLoginPassword(e.target.value)} type="password" placeholder="••••••••" onKeyDown={e => e.key === "Enter" && handleLogin()} style={S.input} />
        </div>
        <button onClick={handleLogin} style={{ ...S.btnPrimary, width: "100%", padding: "13px", letterSpacing: "3px" }}>Ingresar</button>
        <a href="/" style={{ display: "block", textAlign: "center", marginTop: "12px", fontSize: "11px", color: "#888", textDecoration: "none" }}>← Volver a la tienda</a>
      </div>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Barlow:wght@400;500;600;700&display=swap'); *{box-sizing:border-box}`}</style>
    </div>
  );

  return (
    <div style={{ fontFamily: "'Barlow', sans-serif", background: "#F7F6F4", minHeight: "100vh" }}>
      <div style={{ background: "#0A0A0A", color: "#fff", padding: "0 32px", height: "56px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
          <span style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: "20px", letterSpacing: "3px" }}>L'MODAS</span>
          <span style={{ fontSize: "11px", color: "#555", letterSpacing: "1px", textTransform: "uppercase" }}>Panel Admin</span>
        </div>
        <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
          <a href="/" target="_blank" style={{ fontSize: "14px", color: "#888", letterSpacing: "1px", textTransform: "uppercase", textDecoration: "none" }}>Ver tienda →</a>
          <button onClick={handleLogout} style={{ ...S.btnPrimary, padding: "6px 14px", border: "1px solid #dbd5d5", color: "#fff" }}>Salir</button>
        </div>
      </div>

      <div style={{ maxWidth: "1000px", margin: "0 auto", padding: "32px 24px" }}>
        <div style={{ display: "flex", gap: "0", marginBottom: "32px", borderBottom: "2px solid #DCDCDC", background: "#fff" }}>
          <button onClick={() => setTab("productos")} style={{ padding: "14px 28px", background: "none", border: "none", fontFamily: "inherit", fontSize: "12px", fontWeight: 700, letterSpacing: "2px", textTransform: "uppercase", cursor: "pointer", color: tab === "productos" ? "#0A0A0A" : "#888", borderBottom: tab === "productos" ? "2px solid #0A0A0A" : "2px solid transparent", marginBottom: "-2px" }}>👗 Prendas</button>
          <button onClick={() => setTab("banners")} style={{ padding: "14px 28px", background: "none", border: "none", fontFamily: "inherit", fontSize: "12px", fontWeight: 700, letterSpacing: "2px", textTransform: "uppercase", cursor: "pointer", color: tab === "banners" ? "#0A0A0A" : "#888", borderBottom: tab === "banners" ? "2px solid #0A0A0A" : "2px solid transparent", marginBottom: "-2px" }}>🖼 Banners</button>
          <button onClick={() => setTab("config")} style={{ padding: "14px 28px", background: "none", border: "none", fontFamily: "inherit", fontSize: "12px", fontWeight: 700, letterSpacing: "2px", textTransform: "uppercase", cursor: "pointer", color: tab === "config" ? "#0A0A0A" : "#888", borderBottom: tab === "config" ? "2px solid #0A0A0A" : "2px solid transparent", marginBottom: "-2px" }}>🏪 Mi tienda</button>
        </div>

        {/* ── PRODUCTOS ── */}
        {tab === "productos" && (
          <>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "20px", flexWrap: "wrap", gap: "12px" }}>
              <h2 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: "28px", letterSpacing: "2px", color: "#0A0A0A" }}>Gestión de prendas ({products.length})</h2>
              <button onClick={openAdd} style={S.btnPrimary}>+ Agregar prenda</button>
            </div>
            <div style={{ overflowX: "auto", background: "#fff", border: "1px solid #DCDCDC" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", minWidth: "700px" }}>
                <thead>
                  <tr>{["Foto", "Prenda", "Género", "Subcategoría", "Precio", "Stock", "Nuevo", "Acciones"].map(h => (
                    <th key={h} style={{ padding: "12px 14px", textAlign: "left", fontSize: "10px", fontWeight: 700, letterSpacing: "2px", textTransform: "uppercase", color: "#888", background: "#F7F6F4", borderBottom: "1px solid #DCDCDC" }}>{h}</th>
                  ))}</tr>
                </thead>
                <tbody>
                  {products.map(p => (
                    <tr key={p.id} style={{ borderBottom: "1px solid #DCDCDC" }}>
                      <td style={{ padding: "10px 14px" }}>
                        <div style={{ width: "44px", height: "44px", background: "#F7F6F4", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>
                          {p.image_url ? <img src={p.image_url} alt={p.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <span style={{ fontSize: "20px" }}>{p.emoji}</span>}
                        </div>
                      </td>
                      <td style={{ padding: "10px 14px", fontWeight: 500, fontSize: "13px", color: "#0A0A0A" }}>{p.name}</td>
                      <td style={{ padding: "10px 14px" }}>
                        <span style={{ fontSize: "10px", fontWeight: 700, letterSpacing: "1px", textTransform: "uppercase", padding: "3px 8px", background: p.genero === "mujer" ? "#FFE5EF" : p.genero === "hombre" ? "#E5EEFF" : "#E5F5EE", color: p.genero === "mujer" ? "#CC3366" : p.genero === "hombre" ? "#3366CC" : "#336644" }}>{p.genero}</span>
                      </td>
                      <td style={{ padding: "10px 14px", fontSize: "12px", color: "#0A0A0A", textTransform: "uppercase", letterSpacing: "1px" }}>{p.subcategoria}</td>
                      <td style={{ padding: "10px 14px", fontFamily: "'Bebas Neue', sans-serif", fontSize: "17px", color: "#0A0A0A" }}>S/ {p.price}</td>
                      <td style={{ padding: "10px 14px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                          <button onClick={() => changeStock(p.id, -1)} style={{ width: "22px", height: "22px", border: "1px solid #DCDCDC", background: "#fff", cursor: "pointer", color: "#0A0A0A" }}>−</button>
                          <span style={{ fontWeight: 600, minWidth: "20px", textAlign: "center", color: p.stock === 0 ? "#AA2222" : p.stock < 5 ? "#cac705" : "#0A0A0A" }}>{p.stock}</span>
                          <button onClick={() => changeStock(p.id, 1)} style={{ width: "22px", height: "22px", border: "1px solid #DCDCDC", background: "#fff", cursor: "pointer", color: "#0A0A0A" }}>+</button>
                        </div>
                      </td>
                      <td style={{ padding: "10px 14px" }}>
                        <button onClick={() => toggleNuevo(p)} style={{ padding: "4px 10px", border: p.es_nuevo ? "none" : "1px solid #0A0A0A", background: p.es_nuevo ? "#0A0A0A" : "#fff", color: p.es_nuevo ? "#fff" : "#0A0A0A", fontFamily: "inherit", fontSize: "10px", fontWeight: 700, letterSpacing: "1px", cursor: "pointer" }}>
                          {p.es_nuevo ? "⭐ Nuevo" : "Marcar"}
                        </button>
                      </td>
                      <td style={{ padding: "10px 14px" }}>
                        <div style={{ display: "flex", gap: "4px" }}>
                          <button onClick={() => openEdit(p)} style={{ padding: "4px 10px", border: "1px solid #1a4beb", background: "#fff", fontFamily: "inherit", fontSize: "10px", fontWeight: 600, letterSpacing: "1px", textTransform: "uppercase", cursor: "pointer", color: "#050d85" }}>Editar</button>
                          <button onClick={() => deleteProduct(p.id)} style={{ padding: "4px 10px", border: "1px solid #a82020", background: "#fff", fontFamily: "inherit", fontSize: "10px", fontWeight: 600, letterSpacing: "1px", textTransform: "uppercase", cursor: "pointer", color: "#AA2222" }}>Eliminar</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* ── BANNERS ── */}
        {tab === "banners" && (
          <>
            <div style={{ marginBottom: "20px" }}>
              <h2 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: "28px", letterSpacing: "2px", color: "#0A0A0A", marginBottom: "6px" }}>Gestión de banners</h2>
              <p style={{ fontSize: "13px", color: "#888" }}>Los banners aparecen en el hero de la página principal. El <strong>orden</strong> determina la posición: 1 = izquierda grande, 2 = arriba derecha, 3 = abajo izquierda, 4 = abajo derecha.</p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "16px" }}>
              {banners.map(b => (
                <div key={b.id} style={{ background: "#fff", border: "1px solid #DCDCDC", overflow: "hidden" }}>
                  {/* Preview del banner */}
                  <div style={{ height: "160px", background: "#111", position: "relative", overflow: "hidden" }}>
                    {b.imagen_url
                      ? <img src={b.imagen_url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", opacity: 0.75 }} />
                      : <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "32px", opacity: 0.3 }}>🖼</div>
                    }
                    <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to top, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0.1) 60%)" }} />
                    <div style={{ position: "absolute", top: "8px", left: "8px", background: "#0A0A0A", color: "#fff", padding: "2px 8px", fontSize: "10px", fontWeight: 700, letterSpacing: "1px" }}>
                      Posición {b.orden}
                    </div>
                    {b.titulo && <span style={{ position: "absolute", bottom: "10px", left: "10px", fontFamily: "'Bebas Neue', sans-serif", fontSize: "18px", color: "#fff", letterSpacing: "1px" }}>{b.titulo}</span>}
                    {!b.activo && <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center" }}><span style={{ color: "#fff", fontSize: "11px", fontWeight: 700, letterSpacing: "2px", textTransform: "uppercase" }}>Inactivo</span></div>}
                  </div>
                  <div style={{ padding: "12px" }}>
                    {b.subtitulo && <p style={{ fontSize: "10px", color: "#B8960C", fontWeight: 600, letterSpacing: "1px", textTransform: "uppercase", marginBottom: "4px" }}>{b.subtitulo}</p>}
                    <p style={{ fontSize: "12px", color: "#888", marginBottom: "10px" }}>Enlace: {b.enlace || "—"}</p>
                    <div style={{ display: "flex", gap: "6px" }}>
                      <button onClick={() => openBannerEdit(b)} style={{ ...S.btnSecondary, padding: "6px 12px", fontSize: "10px", flex: 1 }}>Editar</button>
                      <button onClick={() => toggleBanner(b)} style={{ padding: "6px 12px", border: "1px solid #DCDCDC", background: b.activo ? "#F7F6F4" : "#0A0A0A", color: b.activo ? "#888" : "#fff", fontFamily: "inherit", fontSize: "10px", fontWeight: 600, cursor: "pointer", flex: 1 }}>
                        {b.activo ? "Desactivar" : "Activar"}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* ── CONFIG ── */}
        {tab === "config" && (
          <>
            <h2 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: "28px", letterSpacing: "2px", color: "#0A0A0A", marginBottom: "28px" }}>Configuración de la tienda</h2>
            <div style={{ maxWidth: "560px", background: "#fff", padding: "28px", border: "1px solid #DCDCDC", display: "flex", flexDirection: "column", gap: "18px" }}>
              <div>
                <label style={S.label}>Logo de la tienda</label>
                <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                  <div style={{ width: "80px", height: "80px", border: "1px solid #DCDCDC", display: "flex", alignItems: "center", justifyContent: "center", background: "#F7F6F4", overflow: "hidden" }}>
                    {logoPreview || configForm.logo_url ? <img src={logoPreview || configForm.logo_url || ""} alt="Logo" style={{ width: "100%", height: "100%", objectFit: "contain" }} /> : <span style={{ fontSize: "28px" }}>🏪</span>}
                  </div>
                  <div>
                    <input ref={logoRef} type="file" accept="image/*" style={{ display: "none" }} onChange={e => { const f = e.target.files?.[0]; if (f) { setLogoFile(f); setLogoPreview(URL.createObjectURL(f)); } }} />
                    <button onClick={() => logoRef.current?.click()} style={S.btnSecondary}>Subir logo</button>
                    <p style={{ fontSize: "11px", color: "#888", marginTop: "4px" }}>Se comprime automáticamente</p>
                  </div>
                </div>
              </div>
              {[
                { label: "Nombre de la tienda", key: "nombre", placeholder: "L'modas" },
                { label: "Número de WhatsApp", key: "whatsapp", placeholder: "51999999999" },
                { label: "Ciudad", key: "ciudad", placeholder: "Tacna, Perú" },
                { label: "Descripción", key: "descripcion", placeholder: "Moda para todos" },
              ].map(({ label, key, placeholder }) => (
                <div key={key}>
                  <label style={S.label}>{label}</label>
                  <input value={(configForm as any)[key] || ""} onChange={e => setConfigForm({ ...configForm, [key]: e.target.value })} placeholder={placeholder} style={S.input} />
                </div>
              ))}
              <button onClick={saveConfig} disabled={savingConfig} style={{ ...S.btnPrimary, padding: "13px", letterSpacing: "3px", opacity: savingConfig ? 0.6 : 1 }}>
                {savingConfig ? "Guardando..." : "Guardar configuración"}
              </button>
            </div>
          </>
        )}
      </div>

      {/* ── MODAL BANNER ── */}
      {bannerModal && editingBanner && (
        <div onClick={e => { if (e.target === e.currentTarget) setBannerModal(false); }} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, padding: "16px" }}>
          <div style={{ background: "#fff", width: "100%", maxWidth: "480px", border: "1px solid #DCDCDC" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "18px 24px", borderBottom: "1px solid #DCDCDC" }}>
              <h3 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: "22px", letterSpacing: "2px" }}>EDITAR BANNER</h3>
              <button onClick={() => setBannerModal(false)} style={{ background: "none", border: "none", fontSize: "20px", cursor: "pointer", color: "#888" }}>✕</button>
            </div>
            <div style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "14px" }}>

              {/* FOTO DEL BANNER */}
              <div>
                <label style={S.label}>Foto del banner <span style={{ color: "#B8960C", fontWeight: 400, textTransform: "none" }}>· Foto de modelo o promoción</span></label>
                <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                  <div style={{ width: "100px", height: "70px", background: "#111", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, position: "relative" }}>
                    {bannerPreview
                      ? <img src={bannerPreview} alt="preview" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                      : <span style={{ fontSize: "24px", opacity: 0.3 }}>🖼</span>
                    }
                  </div>
                  <div>
                    <input ref={bannerFileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={e => { const f = e.target.files?.[0]; if (f) { setBannerFile(f); setBannerPreview(URL.createObjectURL(f)); } }} />
                    <button onClick={() => bannerFileRef.current?.click()} style={S.btnSecondary}>Seleccionar foto</button>
                    <p style={{ fontSize: "11px", color: "#888", marginTop: "4px" }}>Recomendado: foto vertical de modelo</p>
                  </div>
                </div>
              </div>

              <div>
                <label style={S.label}>Título</label>
                <input value={bannerForm.titulo} onChange={e => setBannerForm({ ...bannerForm, titulo: e.target.value })} placeholder="Ej: MUJER" style={S.input} />
              </div>
              <div>
                <label style={S.label}>Subtítulo / Promoción</label>
                <input value={bannerForm.subtitulo} onChange={e => setBannerForm({ ...bannerForm, subtitulo: e.target.value })} placeholder="Ej: Nueva colección · Hasta 20% off" style={S.input} />
              </div>
              <div>
                <label style={S.label}>Enlace (al hacer clic va a...)</label>
                <select value={bannerForm.enlace} onChange={e => setBannerForm({ ...bannerForm, enlace: e.target.value })} style={S.input}>
                  <option value="">Sin enlace</option>
                  <option value="mujer">Mujer</option>
                  <option value="hombre">Hombre</option>
                  <option value="accesorio">Accesorios</option>
                  <option value="nuevo">Lo Nuevo</option>
                </select>
              </div>
              <div>
                <label style={S.label}>Orden (posición en el hero)</label>
                <select value={bannerForm.orden} onChange={e => setBannerForm({ ...bannerForm, orden: Number(e.target.value) })} style={S.input}>
                  <option value={1}>1 — Izquierda grande</option>
                  <option value={2}>2 — Arriba derecha</option>
                  <option value={3}>3 — Abajo centro</option>
                  <option value={4}>4 — Abajo derecha</option>
                </select>
              </div>

              <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end", paddingTop: "16px", borderTop: "1px solid #DCDCDC" }}>
                <button onClick={() => setBannerModal(false)} style={S.btnSecondary}>Cancelar</button>
                <button onClick={saveBanner} disabled={savingBanner} style={{ ...S.btnPrimary, opacity: savingBanner ? 0.6 : 1 }}>
                  {savingBanner ? "Guardando..." : "Guardar banner"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL PRODUCTO ── */}
      {modal && (
        <div onClick={e => { if (e.target === e.currentTarget) setModal(false); }} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, padding: "16px" }}>
          <div style={{ background: "#FAF7F2", borderRadius: "14px", boxShadow: "0 20px 60px rgba(0,0,0,.20)", color: "#fff", width: "100%", maxWidth: "540px", maxHeight: "92vh", overflow: "hidden", border: "1px solid #DCDCDC" }}>
            <div className="modal-box" style={{maxHeight: "92vh",overflowY: "auto"}}> 
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "18px 24px", borderBottom: "none", position: "sticky", top: 0, background: "#222222", zIndex: 1 }}>
              <h3 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: "24px", letterSpacing: "3px", color: "#fff" }}>{editing ? "EDITAR PRENDA" : "NUEVA PRENDA"}</h3>
              <button onClick={() => setModal(false)} style={{ background: "none", border: "none", fontSize: "20px", cursor: "pointer", color: "#fff" }}>✕</button>
            </div>
            <div style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "14px" }}>
              {formError && <div style={{ background: "#FFF5F5", border: "1px solid #FFCCCC", color: "#AA2222", padding: "10px 14px", fontSize: "13px" }}>{formError}</div>}
              <div>
                <label style={S.label}>Foto principal <span style={{ color: "#B8960C", fontWeight: 400, textTransform: "none" }}>· Se comprime automáticamente</span></label>
                <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                  <div style={{ width: "80px", height: "80px", background: "#fff", border: "2px dashed #B08968", borderRadius: "10px", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    {imagePreview ? <img src={imagePreview} alt="preview" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <span style={{ fontSize: "32px" }}>{form.emoji}</span>}
                  </div>
                  <div>
                    <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={e => { const f = e.target.files?.[0]; if (f) { setImageFile(f); setImagePreview(URL.createObjectURL(f)); } }} />
                    <button onClick={() => fileRef.current?.click()} style={S.btnSecondary}>Seleccionar foto</button>
                  </div>
                </div>
              </div>
              <div>
                <label style={S.label}>Fotos adicionales</label>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "8px" }}>
                  {existingImages.map(img => (
                    <div key={img.id} style={{ position: "relative" }}>
                      <img src={img.image_url} alt="" style={{ width: "56px", height: "56px", objectFit: "cover", border: "1px solid #DCDCDC" }} />
                      <button onClick={() => deleteExistingImage(img)} style={{ position: "absolute", top: "-6px", right: "-6px", width: "18px", height: "18px", border: "none", background: "#AA2222", color: "#fff", borderRadius: "50%", fontSize: "10px", cursor: "pointer" }}>✕</button>
                    </div>
                  ))}
                  {extraPreviews.map((src, i) => <img key={i} src={src} alt="" style={{ width: "56px", height: "56px", objectFit: "cover", border: "1px solid #B8960C" }} />)}
                </div>
                <input ref={extraFileRef} type="file" accept="image/*" multiple style={{ display: "none" }} onChange={e => { const files = Array.from(e.target.files || []); setExtraImages(p => [...p, ...files]); setExtraPreviews(p => [...p, ...files.map(f => URL.createObjectURL(f))]); }} />
                <button onClick={() => extraFileRef.current?.click()} style={S.btnSecondary}>+ Agregar fotos</button>
              </div>
              <div>
                <label style={S.label}>Nombre <span style={{ color: "#AA2222" }}>*</span></label>
                <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Ej: Vestido Elegante Negro" style={S.input} />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
                <div>
                  <label style={S.label}>Género <span style={{ color: "#AA2222" }}>*</span></label>
                  <select value={form.genero} onChange={e => setForm({ ...form, genero: e.target.value, subcategoria: "" })} style={S.input}>
                    <option value="">Seleccionar...</option>
                    <option value="mujer">Mujer</option>
                    <option value="hombre">Hombre</option>
                    <option value="accesorio">Accesorio</option>
                  </select>
                </div>
                <div>
                  <label style={S.label}>Subcategoría <span style={{ color: "#AA2222" }}>*</span></label>
                  <select value={form.subcategoria} onChange={e => setForm({ ...form, subcategoria: e.target.value })} style={S.input} disabled={!form.genero}>
                    <option value="">{form.genero ? "Seleccionar..." : "Elige género primero"}</option>
                    {(SUBCATS[form.genero] || []).map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label style={S.label}>Precio (S/) <span style={{ color: "#AA2222" }}>*</span></label>
                  <input type="number" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} placeholder="150" style={S.input} />
                </div>
                <div>
                  <label style={S.label}>Stock</label>
                  <input type="number" value={form.stock} onChange={e => setForm({ ...form, stock: e.target.value })} placeholder="10" style={S.input} />
                </div>
              </div>
              <div>
                <label style={S.label}>Descripción</label>
                <input value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Describe la prenda..." style={S.input} />
              </div>
              <div style={{
                display: "flex", alignItems: "center", gap: "12px", padding: "14px", border: form.es_nuevo ? "1px solid #B08968" : "1px solid #DDD4C8", background: form.es_nuevo ? "rgba(176,137,104,.12)" : "#fff", borderRadius: "8px"
              }}>
                <input type="checkbox" id="es_nuevo" checked={form.es_nuevo} onChange={e => setForm({ ...form, es_nuevo: e.target.checked })} style={{ width: "18px", height: "18px", cursor: "pointer" }} />
                <label htmlFor="es_nuevo" style={{ fontSize: "13px", fontWeight: 500,color:"#111", cursor: "pointer" }}>⭐ Marcar como <strong>Nuevo</strong> — aparece primero en el home</label>
              </div>
              <div>
                <label style={S.label}>Tallas disponibles</label>
                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                  {TALLAS_OPTS.map(t => (
                    <button key={t} onClick={() => toggleTalla(t)} style={{
                      padding: "6px 12px",
                      border: form.tallas.includes(t)
                        ? "1px solid #B08968"
                        : "1px solid #E6DDD2",
                      background: form.tallas.includes(t)
                        ? "#B08968"
                        : "#fff",
                      color: form.tallas.includes(t) ? "#fff" : "#666",
                      fontFamily: "inherit",
                      fontSize: "11px",
                      fontWeight: 600,
                      cursor: "pointer",
                      borderRadius: "6px"
                    }}>{t}</button>
                  ))}
                </div>
              </div>
              <div>
                <label style={S.label}>Colores disponibles</label>
                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                  {COLORES_OPTS.map(c => (
                    <button key={c} onClick={() => toggleColor(c)} style={{
                      padding: "6px 12px",
                      border: form.tallas.includes(c)
                        ? "1px solid #B08968"
                        : "1px solid #E6DDD2",
                      background: form.tallas.includes(c)
                        ? "#B08968"
                        : "#fff",
                      color: form.tallas.includes(c) ? "#fff" : "#666",
                      fontFamily: "inherit",
                      fontSize: "11px",
                      fontWeight: 600,
                      cursor: "pointer",
                      borderRadius: "6px"
                    }}>{c}</button>
                  ))}
                </div>
              </div>
              <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end", paddingTop: "16px", borderTop: "1px solid #E6DDD2" }}>
                <button onClick={() => setModal(false)} style={S.btnSecondary}>Cancelar</button>
                <button onClick={saveProduct} disabled={uploading} style={{ ...S.btnPrimary, opacity: uploading ? 0.6 : 1 }}>
                  {uploading ? "Guardando..." : editing ? "Guardar cambios" : "Agregar prenda"}
                </button>
              </div>
            </div>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Barlow:wght@300;400;500;600;700&display=swap');
        * { box-sizing: border-box; }
      `}</style>
    </div>
  );
}