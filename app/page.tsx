"use client";
import { useState, useEffect } from "react";
import { supabase } from "../lib/supabase";

// ── TIPOS ──────────────────────────────────────────────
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

type Config = {
  nombre: string;
  whatsapp: string;
  ciudad: string;
  descripcion: string;
  logo_url: string | null;
};

type ProductoImagen = {
  id: number;
  producto_id: number;
  image_url: string;
  orden: number;
};

// ── MEGA MENU ──────────────────────────────────────────
const MENU = [
  {
    label: "Lo Nuevo",
    key: "nuevo",
    sub: [],
  },
  {
    label: "Mujer",
    key: "mujer",
    sub: ["Vestidos", "Blusas/Camisas", "Casacas"],
  },
  {
    label: "Hombre",
    key: "hombre",
    sub: ["Camisas", "Polos", "Casacas", "Pantalones", "Bermudas/Shorts", "Chalecos"],
  },
  {
    label: "Accesorios",
    key: "accesorio",
    sub: ["Billeteras", "Monederos", "Correas"],
  },
];

export default function Store() {
  const [products, setProducts] = useState<Producto[]>([]);
  const [config, setConfig] = useState<Config | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [view, setView] = useState<"home" | "categoria" | "producto">("home");
  const [filtroGenero, setFiltroGenero] = useState<string>("");
  const [filtroSub, setFiltroSub] = useState<string>("");
  const [selectedProduct, setSelectedProduct] = useState<Producto | null>(null);
  const [productImages, setProductImages] = useState<ProductoImagen[]>([]);
  const [activeImage, setActiveImage] = useState<string | null>(null);

  useEffect(() => { fetchAll(); }, []);

  async function fetchAll() {
    setLoading(true);
    const [{ data: prods }, { data: conf }] = await Promise.all([
      supabase.from("productos").select("*").order("es_nuevo", { ascending: false }).order("id"),
      supabase.from("config").select("*").eq("id", 1).single(),
    ]);
    if (prods) setProducts(prods);
    if (conf) setConfig(conf);
    setLoading(false);
  }

  async function openProduct(p: Producto) {
    setSelectedProduct(p);
    setActiveImage(p.image_url);
    const { data } = await supabase.from("producto_imagenes").select("*").eq("producto_id", p.id).order("orden");
    setProductImages(data || []);
    setView("producto");
    window.scrollTo(0, 0);
  }

  function goToCategoria(genero: string, sub?: string) {
    setFiltroGenero(genero);
    setFiltroSub(sub || "");
    setView("categoria");
    setActiveMenu(null);
    window.scrollTo(0, 0);
  }

  const nuevos = products.filter(p => p.es_nuevo);
  const mujer = products.filter(p => p.genero === "mujer");
  const hombre = products.filter(p => p.genero === "hombre");
  const accesorios = products.filter(p => p.genero === "accesorio");

  const filtrados = products.filter(p => {
    if (filtroGenero === "nuevo") return p.es_nuevo;
    const matchGenero = p.genero === filtroGenero;
    const matchSub = filtroSub ? p.subcategoria === filtroSub : true;
    return matchGenero && matchSub;
  });

  const nombre = config?.nombre || "L'modas";
  const ciudad = config?.ciudad || "Tacna, Perú";

  function waLink(p: Producto) {
    const wa = config?.whatsapp || "51999999999";
    const msg = encodeURIComponent(`Hola! Me interesa: *${p.name}* (S/ ${p.price}). ¿Está disponible?`);
    return `https://wa.me/${wa}?text=${msg}`;
  }

  // ── CARD DE PRODUCTO ──────────────────────────────
  function ProductCard({ p }: { p: Producto }) {
    return (
      <div onClick={() => openProduct(p)} style={{ background: "#fff", cursor: "pointer", border: "1px solid #DCDCDC" }}>
        <div style={{ height: "280px", background: "#F7F6F4", position: "relative", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>
          {p.image_url
            ? <img src={p.image_url} alt={p.name} style={{ width: "100%", height: "100%", objectFit: "cover", transition: "transform .3s" }} />
            : <span style={{ fontSize: "64px" }}>{p.emoji}</span>
          }
          {p.es_nuevo && <span style={{ position: "absolute", top: 0, left: 0, background: "#0A0A0A", color: "#fff", padding: "4px 10px", fontSize: "9px", fontWeight: 700, letterSpacing: "2px", textTransform: "uppercase" }}>Nuevo</span>}
          {p.stock === 0 && <span style={{ position: "absolute", top: 0, left: 0, background: "#888", color: "#fff", padding: "4px 10px", fontSize: "9px", fontWeight: 700, letterSpacing: "2px", textTransform: "uppercase" }}>Agotado</span>}
          {p.stock > 0 && p.stock < 5 && !p.es_nuevo && <span style={{ position: "absolute", top: 0, left: 0, background: "#B8960C", color: "#fff", padding: "4px 10px", fontSize: "9px", fontWeight: 700, letterSpacing: "2px", textTransform: "uppercase" }}>Últimas piezas</span>}
        </div>
        <div style={{ padding: "14px" }}>
          <p style={{ fontSize: "10px", fontWeight: 600, letterSpacing: "2px", textTransform: "uppercase", color: "#888", marginBottom: "4px" }}>{p.subcategoria}</p>
          <p style={{ fontSize: "15px", fontWeight: 500, marginBottom: "6px", lineHeight: 1.3 }}>{p.name}</p>
          <p style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: "20px", letterSpacing: "1px" }}>S/ {p.price}</p>
        </div>
      </div>
    );
  }

  // ── SECCIÓN DE PRODUCTOS ───────────────────────────
  function ProductSection({ title, items, genero }: { title: string, items: Producto[], genero: string }) {
    if (items.length === 0) return null;
    return (
      <div style={{ padding: "48px 24px", borderBottom: "1px solid #DCDCDC" }}>
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: "28px" }}>
          <h2 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: "32px", letterSpacing: "2px" }}>{title}</h2>
          <button onClick={() => goToCategoria(genero)} style={{ background: "none", border: "none", fontFamily: "inherit", fontSize: "11px", fontWeight: 600, letterSpacing: "2px", textTransform: "uppercase", color: "#888", cursor: "pointer", borderBottom: "1px solid #DCDCDC" }}>Ver todo →</button>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "16px" }}>
          {items.slice(0, 4).map(p => <ProductCard key={p.id} p={p} />)}
        </div>
      </div>
    );
  }

  return (
    <div style={{ fontFamily: "'Barlow', sans-serif", background: "#fff", color: "#0A0A0A", minHeight: "100vh" }}>

      {/* TOP BAR */}
      <div style={{ background: "#0A0A0A", color: "#fff", textAlign: "center", padding: "8px", fontSize: "11px", letterSpacing: "2px", textTransform: "uppercase" }}>
        Envíos a toda la ciudad · <span style={{ color: "#B8960C" }}>Nueva colección disponible</span> · {ciudad}
      </div>

      {/* NAV */}
      <nav style={{ background: "#fff", borderBottom: "1px solid #DCDCDC", position: "sticky", top: 0, zIndex: 100 }}>
        {/* NAV TOP */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 32px", height: "64px" }}>
          <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: "26px", letterSpacing: "4px", cursor: "pointer" }} onClick={() => setView("home")}>
            {config?.logo_url
              ? <img src={config.logo_url} alt={nombre} style={{ height: "56px", width: "auto", objectFit: "contain" }} />
              : nombre.toUpperCase()
            }
          </div>
          <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
            <a href="/admin" style={{ background: "#0A0A0A", color: "#fff", padding: "8px 16px", fontSize: "11px", fontWeight: 700, letterSpacing: "1px", textTransform: "uppercase", textDecoration: "none" }}>Admin</a>
          </div>
        </div>

        {/* MEGA MENU */}
        <div style={{ display: "flex", borderTop: "1px solid #DCDCDC" }}
          onMouseLeave={() => setActiveMenu(null)}>
          {MENU.map(item => (
            <div key={item.key} style={{ position: "relative" }}
              onMouseEnter={() => setActiveMenu(item.key)}>
              <button
                onClick={() => goToCategoria(item.key)}
                style={{ padding: "14px 24px", background: "none", border: "none", fontFamily: "inherit", fontSize: "12px", fontWeight: 600, letterSpacing: "2px", textTransform: "uppercase", color: activeMenu === item.key ? "#0A0A0A" : "#888", cursor: "pointer", borderBottom: activeMenu === item.key ? "2px solid #0A0A0A" : "2px solid transparent", transition: "all .2s" }}>
                {item.label}
              </button>

              {/* DROPDOWN */}
              {activeMenu === item.key && item.sub.length > 0 && (
                <div style={{ position: "absolute", top: "100%", left: 0, background: "#fff", border: "1px solid #DCDCDC", borderTop: "none", minWidth: "200px", zIndex: 200, boxShadow: "0 8px 24px rgba(0,0,0,0.08)" }}>
                  {item.sub.map(sub => (
                    <button key={sub} onClick={() => goToCategoria(item.key, sub)}
                      style={{ display: "block", width: "100%", padding: "12px 20px", background: "none", border: "none", borderBottom: "1px solid #F5F5F5", fontFamily: "inherit", fontSize: "12px", fontWeight: 500, letterSpacing: "1px", textTransform: "uppercase", color: "#666", cursor: "pointer", textAlign: "left", transition: "all .2s" }}
                      onMouseEnter={e => { (e.target as HTMLElement).style.background = "#F7F6F4"; (e.target as HTMLElement).style.color = "#0A0A0A"; }}
                      onMouseLeave={e => { (e.target as HTMLElement).style.background = "none"; (e.target as HTMLElement).style.color = "#666"; }}>
                      {sub}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </nav>

      {/* ── HOME ── */}
      {view === "home" && (
        <>
          {/* HERO */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", minHeight: "520px", background: "#0A0A0A" }} className="hero-grid">
            <div style={{ background: "#F7F6F4", padding: "64px 48px", display: "flex", flexDirection: "column", justifyContent: "center", gap: "20px", position: "relative", overflow: "hidden" }}>
              <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "200px", opacity: 0.04 }}>👗</div>
              <div style={{ position: "relative", zIndex: 2 }}>
                <p style={{ fontSize: "11px", letterSpacing: "3px", textTransform: "uppercase", color: "#B8960C", marginBottom: "12px", fontWeight: 600 }}>Nueva colección 2026</p>
                <h1 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: "clamp(56px, 9vw, 88px)", lineHeight: 0.9, letterSpacing: "2px", color: "#0A0A0A", marginBottom: "20px" }}>DEFINE<br/>TU<br/>ESTILO</h1>
                <p style={{ fontSize: "16px", color: "#888", lineHeight: 1.8, maxWidth: "300px", marginBottom: "28px" }}>Ropa elegante, casual y juvenil para la mujer y el hombre moderno de {ciudad}.</p>
                <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
                  <button onClick={() => goToCategoria("mujer")} style={{ padding: "13px 28px", background: "#0A0A0A", color: "#fff", border: "none", fontFamily: "inherit", fontSize: "11px", fontWeight: 700, letterSpacing: "3px", textTransform: "uppercase", cursor: "pointer" }}>Mujer →</button>
                  <button onClick={() => goToCategoria("hombre")} style={{ padding: "13px 28px", background: "transparent", color: "#0A0A0A", border: "1px solid #0A0A0A", fontFamily: "inherit", fontSize: "11px", fontWeight: 700, letterSpacing: "3px", textTransform: "uppercase", cursor: "pointer" }}>Hombre →</button>
                </div>
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateRows: "1fr 1fr", background: "#0A0A0A" }}>
  <div style={{ position: "relative", overflow: "hidden", borderBottom: "1px solid #222" }}>
    {products.find(p => p.genero === "mujer")?.image_url
      ? <img src={products.find(p => p.genero === "mujer")!.image_url!} alt="Mujer" style={{ width: "100%", height: "100%", objectFit: "cover", opacity: 0.85 }} />
      : <div style={{ width: "100%", height: "100%", background: "#111", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "80px" }}>👗</div>
    }
    <span style={{ position: "absolute", top: "12px", right: "12px", background: "#fff", color: "#0A0A0A", padding: "4px 10px", fontSize: "9px", fontWeight: 700, letterSpacing: "2px", textTransform: "uppercase" }}>New Arrival</span>
    <span style={{ position: "absolute", bottom: "12px", left: "12px", fontFamily: "'Bebas Neue', sans-serif", fontSize: "28px", color: "#fff", letterSpacing: "2px" }}>MUJER</span>
  </div>
  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr" }}>
    <div onClick={() => goToCategoria("hombre")} style={{ position: "relative", overflow: "hidden", borderRight: "1px solid #222", cursor: "pointer" }}>
      {products.find(p => p.genero === "hombre")?.image_url
        ? <img src={products.find(p => p.genero === "hombre")!.image_url!} alt="Hombre" style={{ width: "100%", height: "100%", objectFit: "cover", opacity: 0.85 }} />
        : <div style={{ width: "100%", height: "100%", background: "#1a1a1a", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "48px" }}>👔</div>
      }
      <span style={{ position: "absolute", bottom: "10px", left: "10px", background: "#B8960C", color: "#fff", padding: "3px 8px", fontSize: "9px", fontWeight: 700, textTransform: "uppercase" }}>Hombre</span>
    </div>
    <div onClick={() => goToCategoria("accesorio")} style={{ position: "relative", overflow: "hidden", cursor: "pointer" }}>
      {products.find(p => p.genero === "accesorio")?.image_url
        ? <img src={products.find(p => p.genero === "accesorio")!.image_url!} alt="Accesorios" style={{ width: "100%", height: "100%", objectFit: "cover", opacity: 0.85 }} />
        : <div style={{ width: "100%", height: "100%", background: "#1a1a1a", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "48px" }}>💼</div>
      }
      <span style={{ position: "absolute", bottom: "10px", left: "10px", background: "#B8960C", color: "#fff", padding: "3px 8px", fontSize: "9px", fontWeight: 700, textTransform: "uppercase" }}>Accesorios</span>
    </div>
  </div>
</div>
          </div>

          {/* MARQUEE */}
          <div style={{ borderTop: "1px solid #DCDCDC", borderBottom: "1px solid #DCDCDC", padding: "12px 0", overflow: "hidden", whiteSpace: "nowrap" }}>
            <div style={{ display: "inline-flex", gap: "48px", animation: "scroll 25s linear infinite" }}>
              {["Nueva colección", "Vestidos de dama", "Ropa casual", "Ropa elegante", "Accesorios", `Envíos en ${ciudad}`, "Nueva colección", "Vestidos de dama", "Ropa casual", "Ropa elegante", "Accesorios", `Envíos en ${ciudad}`].map((t, i) => (
                <span key={i} style={{ fontSize: "11px", fontWeight: 600, letterSpacing: "3px", textTransform: "uppercase", color: i % 2 === 0 ? "#888" : "#B8960C" }}>{t} {i % 2 === 0 ? "✦" : ""}</span>
              ))}
            </div>
          </div>

          {/* LO NUEVO */}
          {nuevos.length > 0 && (
            <div style={{ padding: "48px 24px", background: "#F7F6F4", borderBottom: "1px solid #DCDCDC" }}>
              <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: "28px" }}>
                <div>
                  <h2 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: "32px", letterSpacing: "2px" }}>Lo Nuevo</h2>
                  <p style={{ fontSize: "12px", color: "#888", letterSpacing: "1px", textTransform: "uppercase" }}>Las últimas incorporaciones</p>
                </div>
                <button onClick={() => goToCategoria("nuevo")} style={{ background: "none", border: "none", fontFamily: "inherit", fontSize: "11px", fontWeight: 600, letterSpacing: "2px", textTransform: "uppercase", color: "#888", cursor: "pointer", borderBottom: "1px solid #DCDCDC" }}>Ver todo →</button>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "16px" }}>
                {nuevos.slice(0, 4).map(p => <ProductCard key={p.id} p={p} />)}
              </div>
            </div>
          )}

          {/* SECCIONES POR GÉNERO */}
          <ProductSection title="Mujer" items={mujer} genero="mujer" />
          <ProductSection title="Hombre" items={hombre} genero="hombre" />
          <ProductSection title="Accesorios" items={accesorios} genero="accesorio" />

          {/* SPLIT BANNER */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", borderTop: "1px solid #DCDCDC" }} className="split-grid">
            <div style={{ padding: "48px 40px", background: "#F7F6F4", borderRight: "1px solid #DCDCDC" }}>
              <h3 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: "36px", letterSpacing: "2px", marginBottom: "8px" }}>CALIDAD QUE SE SIENTE</h3>
              <p style={{ fontSize: "13px", color: "#888", lineHeight: 1.7, maxWidth: "260px", marginBottom: "20px" }}>Cada prenda es seleccionada con atención al detalle para que te sientas seguro y elegante.</p>
              <a href={`https://wa.me/${config?.whatsapp || "51999999999"}`} target="_blank" rel="noreferrer" style={{ fontSize: "11px", fontWeight: 600, letterSpacing: "2px", textTransform: "uppercase", color: "#0A0A0A", textDecoration: "none", borderBottom: "1px solid #0A0A0A", paddingBottom: "2px" }}>Contáctanos →</a>
            </div>
            <div style={{ display: "grid", gridTemplateRows: "1fr 1fr" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "20px", padding: "24px 32px", borderBottom: "1px solid #DCDCDC" }}>
                <span style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: "40px" }}>+200</span>
                <span style={{ fontSize: "12px", color: "#888", lineHeight: 1.5 }}>Clientes satisfechos en {ciudad}</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "20px", padding: "24px 32px" }}>
                <span style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: "40px" }}>100%</span>
                <span style={{ fontSize: "12px", color: "#888", lineHeight: 1.5 }}>Atención personalizada garantizada</span>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ── CATEGORÍA ── */}
      {view === "categoria" && (
        <div style={{ padding: "32px 24px" }}>
          <button onClick={() => setView("home")} style={{ background: "none", border: "none", fontFamily: "inherit", fontSize: "11px", fontWeight: 600, letterSpacing: "2px", textTransform: "uppercase", color: "#888", cursor: "pointer", marginBottom: "24px", display: "flex", alignItems: "center", gap: "6px" }}>← Volver</button>
          <div style={{ marginBottom: "28px", borderBottom: "1px solid #DCDCDC", paddingBottom: "16px" }}>
            <h2 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: "32px", letterSpacing: "2px" }}>
              {filtroSub || MENU.find(m => m.key === filtroGenero)?.label || "Productos"}
            </h2>
            <p style={{ fontSize: "12px", color: "#888", textTransform: "uppercase", letterSpacing: "1px" }}>{filtrados.length} prendas</p>
          </div>

          {/* FILTROS DE SUBCATEGORÍA */}
          {MENU.find(m => m.key === filtroGenero)?.sub && MENU.find(m => m.key === filtroGenero)!.sub.length > 0 && (
            <div style={{ display: "flex", gap: "0", marginBottom: "28px", border: "1px solid #DCDCDC", overflowX: "auto" }}>
              <button onClick={() => setFiltroSub("")} style={{ padding: "10px 20px", border: "none", borderRight: "1px solid #DCDCDC", background: filtroSub === "" ? "#0A0A0A" : "#fff", color: filtroSub === "" ? "#fff" : "#888", fontFamily: "inherit", fontSize: "11px", fontWeight: 600, letterSpacing: "1px", textTransform: "uppercase", cursor: "pointer", whiteSpace: "nowrap" }}>Todos</button>
              {MENU.find(m => m.key === filtroGenero)!.sub.map(sub => (
                <button key={sub} onClick={() => setFiltroSub(sub)} style={{ padding: "10px 20px", border: "none", borderRight: "1px solid #DCDCDC", background: filtroSub === sub ? "#0A0A0A" : "#fff", color: filtroSub === sub ? "#fff" : "#888", fontFamily: "inherit", fontSize: "11px", fontWeight: 600, letterSpacing: "1px", textTransform: "uppercase", cursor: "pointer", whiteSpace: "nowrap" }}>{sub}</button>
              ))}
            </div>
          )}

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "16px" }}>
            {filtrados.length === 0
              ? <div style={{ gridColumn: "1/-1", padding: "48px", textAlign: "center", color: "#888" }}>No hay prendas en esta categoría</div>
              : filtrados.map(p => <ProductCard key={p.id} p={p} />)
            }
          </div>
        </div>
      )}

      {/* ── DETALLE PRODUCTO ── */}
      {view === "producto" && selectedProduct && (
        <div style={{ maxWidth: "900px", margin: "0 auto", padding: "32px 24px" }}>
          <button onClick={() => setView("categoria")} style={{ background: "none", border: "none", fontFamily: "inherit", fontSize: "11px", fontWeight: 600, letterSpacing: "2px", textTransform: "uppercase", color: "#888", cursor: "pointer", marginBottom: "28px" }}>← Volver</button>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "40px" }} className="producto-grid">
            <div>
              <div style={{ height: "440px", background: "#F7F6F4", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "12px", overflow: "hidden" }}>
                {activeImage
                  ? <img src={activeImage} alt={selectedProduct.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  : <span style={{ fontSize: "80px" }}>{selectedProduct.emoji}</span>
                }
              </div>
              {(productImages.length > 0 || selectedProduct.image_url) && (
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  {selectedProduct.image_url && (
                    <div onClick={() => setActiveImage(selectedProduct.image_url)} style={{ width: "64px", height: "64px", border: activeImage === selectedProduct.image_url ? "2px solid #0A0A0A" : "2px solid #DCDCDC", cursor: "pointer", overflow: "hidden" }}>
                      <img src={selectedProduct.image_url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    </div>
                  )}
                  {productImages.map(img => (
                    <div key={img.id} onClick={() => setActiveImage(img.image_url)} style={{ width: "64px", height: "64px", border: activeImage === img.image_url ? "2px solid #0A0A0A" : "2px solid #DCDCDC", cursor: "pointer", overflow: "hidden" }}>
                      <img src={img.image_url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div>
                <p style={{ fontSize: "11px", fontWeight: 600, letterSpacing: "2px", textTransform: "uppercase", color: "#888", marginBottom: "6px" }}>{selectedProduct.subcategoria}</p>
                <h1 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: "36px", letterSpacing: "1px", lineHeight: 1, marginBottom: "8px" }}>{selectedProduct.name}</h1>
                <p style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: "28px", letterSpacing: "1px" }}>S/ {selectedProduct.price}</p>
              </div>
              {selectedProduct.description && (
                <div style={{ borderTop: "1px solid #DCDCDC", paddingTop: "16px" }}>
                  <p style={{ fontSize: "13px", color: "#666", lineHeight: 1.7 }}>{selectedProduct.description}</p>
                </div>
              )}
              {selectedProduct.tallas?.length > 0 && (
                <div style={{ borderTop: "1px solid #DCDCDC", paddingTop: "16px" }}>
                  <p style={{ fontSize: "10px", fontWeight: 700, letterSpacing: "2px", textTransform: "uppercase", color: "#888", marginBottom: "10px" }}>Tallas disponibles</p>
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    {selectedProduct.tallas.map(t => <span key={t} style={{ padding: "6px 14px", border: "1px solid #DCDCDC", fontSize: "12px", fontWeight: 600 }}>{t}</span>)}
                  </div>
                </div>
              )}
              {selectedProduct.colores?.length > 0 && (
                <div style={{ borderTop: "1px solid #DCDCDC", paddingTop: "16px" }}>
                  <p style={{ fontSize: "10px", fontWeight: 700, letterSpacing: "2px", textTransform: "uppercase", color: "#888", marginBottom: "10px" }}>Colores disponibles</p>
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    {selectedProduct.colores.map(c => <span key={c} style={{ padding: "6px 14px", border: "1px solid #DCDCDC", fontSize: "12px", fontWeight: 500 }}>{c}</span>)}
                  </div>
                </div>
              )}
              <div style={{ borderTop: "1px solid #DCDCDC", paddingTop: "16px" }}>
                <span style={{ fontSize: "11px", fontWeight: 700, letterSpacing: "1px", textTransform: "uppercase", padding: "4px 10px", background: selectedProduct.stock === 0 ? "#F5F5F5" : selectedProduct.stock < 5 ? "#FFF8E0" : "#F0F7F0", color: selectedProduct.stock === 0 ? "#888" : selectedProduct.stock < 5 ? "#996600" : "#2D6A2D" }}>
                  {selectedProduct.stock === 0 ? "Agotado" : selectedProduct.stock < 5 ? `Últimas ${selectedProduct.stock} piezas` : `${selectedProduct.stock} disponibles`}
                </span>
              </div>
              {selectedProduct.stock > 0 && (
                <a href={waLink(selectedProduct)} target="_blank" rel="noreferrer" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", padding: "14px", background: "#25D366", color: "#fff", border: "none", fontFamily: "inherit", fontSize: "12px", fontWeight: 700, letterSpacing: "2px", textTransform: "uppercase", cursor: "pointer", textDecoration: "none" }}>
                  💬 Consultar por WhatsApp
                </a>
              )}
              <p style={{ fontSize: "11px", color: "#888", textAlign: "center" }}>Precio final negociable · Pago por billetera digital</p>
            </div>
          </div>
        </div>
      )}

      {/* FOOTER */}
      <footer style={{ background: "#0A0A0A", color: "#fff", padding: "40px 24px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "32px", marginBottom: "32px", paddingBottom: "32px", borderBottom: "1px solid #222" }}>
          <div>
            <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: "28px", letterSpacing: "4px", marginBottom: "8px" }}>{nombre.toUpperCase()}</div>
            <div style={{ fontSize: "12px", color: "#555" }}>{config?.descripcion || "Moda para todos"}</div>
          </div>
          <div>
            <h4 style={{ fontSize: "10px", fontWeight: 700, letterSpacing: "2px", textTransform: "uppercase", color: "#555", marginBottom: "12px" }}>Mujer</h4>
            {["Vestidos","Blusas/Camisas","Casacas"].map(c => <div key={c} onClick={() => goToCategoria("mujer", c)} style={{ fontSize: "13px", color: "#888", marginBottom: "8px", cursor: "pointer" }}>{c}</div>)}
          </div>
          <div>
            <h4 style={{ fontSize: "10px", fontWeight: 700, letterSpacing: "2px", textTransform: "uppercase", color: "#555", marginBottom: "12px" }}>Hombre</h4>
            {["Camisas","Polos","Casacas","Pantalones"].map(c => <div key={c} onClick={() => goToCategoria("hombre", c)} style={{ fontSize: "13px", color: "#888", marginBottom: "8px", cursor: "pointer" }}>{c}</div>)}
          </div>
          <div>
            <h4 style={{ fontSize: "10px", fontWeight: 700, letterSpacing: "2px", textTransform: "uppercase", color: "#555", marginBottom: "12px" }}>Contacto</h4>
            <div style={{ fontSize: "13px", color: "#888", marginBottom: "8px" }}>📍 {ciudad}</div>
            <a href={`https://wa.me/${config?.whatsapp || "51999999999"}`} target="_blank" rel="noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "9px 18px", background: "#25D366", color: "#fff", fontSize: "11px", fontWeight: 600, letterSpacing: "1px", textTransform: "uppercase", textDecoration: "none", marginTop: "4px" }}>💬 WhatsApp</a>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "8px" }}>
          <div style={{ fontSize: "11px", color: "#555" }}>© 2025 {nombre} · Todos los derechos reservados</div>
          <div style={{ fontSize: "11px", color: "#333" }}>Precio final negociable · Pago por billetera digital</div>
        </div>
      </footer>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Barlow:wght@300;400;500;600;700&display=swap');
        * { box-sizing: border-box; }
        @keyframes scroll { from { transform: translateX(0); } to { transform: translateX(-50%); } }
        @media (max-width: 640px) {
          .hero-grid { grid-template-columns: 1fr !important; }
          .hero-grid > div:last-child { display: none !important; }
          .split-grid { grid-template-columns: 1fr !important; }
          .producto-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}