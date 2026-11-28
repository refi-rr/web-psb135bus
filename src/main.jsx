import React, { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ArrowRight, BadgeCheck, BusFront, CalendarDays, Check, ChevronDown, ChevronRight, CircleDollarSign,
  Clock3, Edit3, Eye, Gauge, Headphones, ImagePlus, LayoutDashboard, ListChecks, Loader2, LockKeyhole,
  LogOut, Mail, Map, MapPin, Menu, MessageCircle, PackageCheck, Phone, Plus, Quote, Route, Save,
  Search, Settings, ShieldCheck, Sparkles, Star, Trash2, Upload, UserRound, UsersRound, X
} from 'lucide-react';
import { api } from './api.js';
import './styles.css';

const iconMap = { shield: ShieldCheck, users: UsersRound, map: Map, badge: BadgeCheck, star: Star, route: Route, clock: Clock3, support: Headphones };

const waLink = (number, message = 'Halo, saya ingin bertanya tentang sewa bus/elf.') => `https://wa.me/${String(number || '').replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;

function Logo({ brand, light = false }) {
  return <a className={`logo ${light ? 'logo-light' : ''}`} href="/" aria-label={`${brand?.name || '135 Trans'} - Beranda`}>
    <span className="logo-mark"><BusFront size={22} /></span>
    <span>{brand?.name || '135 Trans'}</span>
  </a>;
}

function LandingPage() {
  const [site, setSite] = useState(null);
  const [error, setError] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [faqOpen, setFaqOpen] = useState(0);
  const [toast, setToast] = useState('');
  const [introPhase, setIntroPhase] = useState('show');

  useEffect(() => {
    api('/api/public/site').then((data) => {
      setSite(data);
      document.title = data.content?.seo?.title || '135 Trans — Sewa Bus & Elf';
      const meta = document.querySelector('meta[name="description"]');
      if (meta) meta.content = data.content?.seo?.description || '';
    }).catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    if (!site) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      setIntroPhase('done');
      return;
    }
    document.body.classList.add('intro-lock');
    const closeTimer = window.setTimeout(() => setIntroPhase('closing'), 1050);
    const doneTimer = window.setTimeout(() => {
      setIntroPhase('done');
      document.body.classList.remove('intro-lock');
    }, 1750);
    return () => {
      window.clearTimeout(closeTimer);
      window.clearTimeout(doneTimer);
      document.body.classList.remove('intro-lock');
    };
  }, [site]);

  useLayoutEffect(() => {
    if (!site) return;
    const root = document.querySelector('.landing');
    if (!root) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion || !('IntersectionObserver' in window)) {
      root.classList.add('motion-reduced');
      return;
    }

    const selectors = [
      '.booking-card', '.section-head', '.section-title-row', '.process-card', '.fleet-card',
      '.about-visual', '.about-copy', '.gallery-grid figure', '.feature-grid article', '.areas-copy', '.area-item',
      '.testimonial-grid article', '.faq-intro', '.accordion', '.cta-grid', '.footer-grid > div'
    ];
    const elements = [...root.querySelectorAll(selectors.join(','))];
    root.classList.add('motion-enabled');
    elements.forEach((element, index) => {
      element.classList.add('motion-reveal');
      element.style.setProperty('--reveal-delay', `${(index % 4) * 75}ms`);
      if (element.matches('.about-visual,.faq-intro,.areas-copy')) element.classList.add('motion-from-left');
      if (element.matches('.about-copy,.accordion')) element.classList.add('motion-from-right');
      if (element.matches('.fleet-card,.feature-grid article,.testimonial-grid article')) element.classList.add('motion-scale');
    });

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -9% 0px', threshold: 0.12 });
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [site]);

  if (!site && !error) return <div className="page-loader"><div className="loader-bus"><BusFront size={38}/></div><p>Menyiapkan perjalanan Anda…</p></div>;
  if (error) return <div className="error-state"><BusFront size={48}/><h1>Website belum dapat dimuat</h1><p>{error}</p><button onClick={() => location.reload()}>Coba lagi</button></div>;

  const { content, fleet, features, areas, faqs, testimonials } = site;
  const brand = content.brand;
  const scrollTo = (id) => { document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }); setMenuOpen(false); };

  async function submitInquiry(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const submit = form.querySelector('button[type="submit"]');
    submit.disabled = true;
    try {
      const data = Object.fromEntries(new FormData(form));
      await api('/api/public/inquiries', { method: 'POST', body: JSON.stringify(data) });
      form.reset();
      setToast('Permintaan diterima. Tim kami akan segera menghubungi Anda.');
    } catch (err) { setToast(err.message); }
    finally { submit.disabled = false; setTimeout(() => setToast(''), 5000); }
  }

  return <div className={`landing ${introPhase === 'done' ? 'intro-complete' : ''}`}>
    {introPhase !== 'done' && <OpeningSequence brand={brand} phase={introPhase}/>} 
    <div className="scroll-progress" aria-hidden="true"/>
    {toast && <div className="toast"><Check size={18}/>{toast}</div>}
    <header className="nav-wrap">
      <nav className="nav container">
        <Logo brand={brand}/>
        <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Buka navigasi">{menuOpen ? <X/> : <Menu/>}</button>
        <div className={`nav-links ${menuOpen ? 'open' : ''}`}>
          <button onClick={() => scrollTo('beranda')}>Beranda</button>
          <button onClick={() => scrollTo('armada')}>Armada</button>
          <button onClick={() => scrollTo('layanan')}>Layanan</button>
          <button onClick={() => scrollTo('tentang')}>Tentang</button>
          <button onClick={() => scrollTo('faq')}>FAQ</button>
        </div>
        <a className="nav-cta" href={waLink(brand.whatsapp)} target="_blank" rel="noreferrer"><MessageCircle size={17}/> Hubungi Kami</a>
      </nav>
    </header>

    <main>
      <section className="hero" id="beranda">
        <div className="hero-blob one"/><div className="hero-blob two"/>
        <div className="container hero-grid">
          <div className="hero-copy reveal">
            <span className="eyebrow"><Sparkles size={16}/>{content.hero.eyebrow}</span>
            <h1>{content.hero.title}<span>{content.hero.accent}</span></h1>
            <p>{content.hero.description}</p>
            <div className="hero-actions">
              <button className="button primary" onClick={() => scrollTo('pesan')}>{content.hero.primaryLabel}<ArrowRight size={18}/></button>
              <button className="button ghost" onClick={() => scrollTo('armada')}>{content.hero.secondaryLabel}</button>
            </div>
            <div className="hero-trust"><span><ShieldCheck/> Armada terawat</span><span><UserRound/> Pengemudi profesional</span></div>
          </div>
          <div className="hero-visual">
            <div className="route-line"><span/><span/><span/></div>
            <div className="hero-image-card"><img src={content.hero.image} alt={content.hero.alt || `Bus pariwisata ${brand.name}`} width="1200" height="800" fetchPriority="high" decoding="async" /></div>
            <div className="floating-card rating"><span><Star fill="currentColor" size={17}/> 4.9</span><small>Kepuasan perjalanan</small></div>
            <div className="floating-card available"><span className="pulse"/><div><strong>Siap berangkat</strong><small>Jadwal fleksibel</small></div></div>
          </div>
        </div>
        <div className="container stats-row">
          {content.stats.map((item, index) => <div className="stat" key={index}><strong>{item.value}</strong><span>{item.label}</span></div>)}
        </div>
      </section>

      <section className="booking-section" id="pesan">
        <div className="container">
          <form className="booking-card" onSubmit={submitInquiry}>
            <div className="booking-heading"><span><CalendarDays/></span><div><strong>Rencanakan perjalanan</strong><small>Ceritakan kebutuhan Anda, tanpa komitmen.</small></div></div>
            <label><span>Nama</span><input required name="name" placeholder="Nama lengkap" /></label>
            <label><span>WhatsApp</span><input required name="phone" placeholder="08xx xxxx xxxx" /></label>
            <label><span>Tujuan</span><input required name="destination" placeholder="Contoh: Yogyakarta" /></label>
            <label><span>Penumpang</span><input required name="passengers" type="number" min="1" max="200" placeholder="30" /></label>
            <label><span>Tanggal</span><input name="tripDate" type="date" /></label>
            <button className="button primary" type="submit"><Search size={17}/> Cek Armada</button>
          </form>
        </div>
      </section>

      <section className="section process-section">
        <div className="container">
          <SectionHead eyebrow="Mudah & Terarah" title="Empat langkah menuju perjalanan nyaman" subtitle="Dari konsultasi hingga hari keberangkatan, prosesnya jelas dan mudah diikuti."/>
          <div className="process-grid">
            {content.process.map((item,index) => <article className="process-card" key={index}><span className="step-number">0{index+1}</span><div className="process-icon">{[<MessageCircle/>,<BusFront/>,<ListChecks/>,<Route/>][index] || <Check/>}</div><h3>{item.title}</h3><p>{item.text}</p>{index < content.process.length-1 && <ChevronRight className="process-arrow"/>}</article>)}
          </div>
        </div>
      </section>

      <section className="section fleet-section" id="armada">
        <div className="container">
          <div className="section-title-row"><SectionHead light eyebrow="Pilihan Armada" title="Temukan kendaraan yang pas" subtitle="Kapasitas dan fasilitas berbeda untuk setiap jenis perjalanan."/><a href={waLink(brand.whatsapp, 'Halo, saya ingin bertanya tentang pilihan armada.')} target="_blank" rel="noreferrer">Konsultasi armada <ArrowRight/></a></div>
          <div className="fleet-grid">
            {fleet.map((item) => <article className="fleet-card" key={item.id}>
              <div className="fleet-image"><span className="capacity"><UsersRound size={14}/>{item.capacity} seat</span><img src={item.imageData} alt={`${item.name} ${brand.name}`} width="800" height="533" loading="lazy" decoding="async"/></div>
              <div className="fleet-content"><span className="category">{item.category}</span><h3>{item.name}</h3><p>{item.description}</p><div className="feature-chips">{item.features.slice(0,3).map((feature)=><span key={feature}><Check/>{feature}</span>)}</div><div className="fleet-bottom"><div><small>Estimasi harga</small><strong>{item.price}</strong></div><a href={waLink(brand.whatsapp, `Halo, saya tertarik dengan ${item.name}.`)} target="_blank" rel="noreferrer" aria-label={`Tanya ${item.name}`}><ArrowRight/></a></div></div>
            </article>)}
          </div>
        </div>
      </section>

      <section className="section about-section" id="tentang">
        <div className="container about-grid">
          <div className="about-visual"><div className="about-shape"/><img src={content.about.image} alt={content.about.alt || `Interior armada ${brand.name}`} width="900" height="700" loading="lazy" decoding="async"/><div className="about-badge"><ShieldCheck/><div><strong>Perjalanan terencana</strong><span>Dari titik jemput sampai tujuan</span></div></div></div>
          <div className="about-copy"><span className="eyebrow">{content.about.eyebrow}</span><h2>{content.about.title}</h2><p>{content.about.description}</p><div className="mini-benefits"><div><PackageCheck/><span><strong>Unit siap jalan</strong><small>Pengecekan sebelum berangkat</small></span></div><div><Gauge/><span><strong>Respons cepat</strong><small>Konsultasi kebutuhan perjalanan</small></span></div></div><a className="button dark" href={waLink(brand.whatsapp)} target="_blank" rel="noreferrer">Kenali layanan kami <ArrowRight/></a></div>
        </div>
      </section>

      {content.gallery?.some(item=>item.image) && <section className="section gallery-section" aria-labelledby="gallery-title"><div className="container"><SectionHead eyebrow="Fasilitas Armada" title="Kenyamanan yang dapat Anda lihat" subtitle="Foto aktual armada kami, dari kabin hingga perlengkapan keselamatan."/><div className="gallery-grid">{content.gallery.filter(item=>item.image).map((item,index)=><figure key={index}><img src={item.image} alt={item.alt || item.title} width="900" height="600" loading="lazy" decoding="async"/><figcaption><strong>{item.title}</strong><span>{item.description}</span></figcaption></figure>)}</div></div></section>}

      <section className="section service-section" id="layanan">
        <div className="container">
          <SectionHead eyebrow="Layanan Kami" title="Detail kecil yang membuat perjalanan berbeda" subtitle="Kami menyiapkan perjalanan sesuai kebutuhan rombongan, bukan sekadar menyediakan kendaraan."/>
          <div className="feature-grid">{features.map((item)=>{const Icon=iconMap[item.icon]||Star;return <article key={item.id}><div className="feature-icon"><Icon/></div><h3>{item.title}</h3><p>{item.description}</p></article>})}</div>
          <div className="areas-panel"><div className="areas-copy"><span className="eyebrow">Area Perjalanan</span><h2>Dari kota Anda, menuju banyak cerita.</h2><p>Rute berikut adalah contoh cakupan populer. Tujuan lain dapat dibicarakan bersama tim kami.</p><a href={waLink(brand.whatsapp, 'Halo, apakah rute perjalanan saya terjangkau?')} target="_blank" rel="noreferrer">Tanyakan rute Anda <ArrowRight/></a></div><div className="area-list">{areas.map((area,index)=><div className="area-item" key={area.id}><span>{String(index+1).padStart(2,'0')}</span><div><strong>{area.name}</strong><p>{area.description}</p></div><MapPin/></div>)}</div></div>
        </div>
      </section>

      <section className="section testimonial-section">
        <div className="container"><SectionHead eyebrow="Cerita Perjalanan" title="Kepercayaan tumbuh dari pengalaman" subtitle="Konten awal berikut adalah contoh dan dapat diganti melalui CMS setelah Anda memiliki ulasan asli."/>
          <div className="testimonial-grid">{testimonials.map((item)=><article key={item.id}><Quote/><p>“{item.quote}”</p><div className="reviewer"><span>{item.name.slice(0,1)}</span><div><strong>{item.name}</strong><small>{item.role}</small></div></div>{item.isSample&&<em>Contoh ulasan</em>}</article>)}</div>
        </div>
      </section>

      <section className="section faq-section" id="faq"><div className="container faq-grid"><div className="faq-intro"><span className="eyebrow">Pertanyaan Populer</span><h2>Yang sering ditanyakan sebelum berangkat</h2><p>Belum menemukan jawaban? Tim kami siap membantu Anda menyusun perjalanan.</p><a className="button primary" href={waLink(brand.whatsapp)} target="_blank" rel="noreferrer"><MessageCircle/> Tanya langsung</a></div><div className="accordion">{faqs.map((faq,index)=><article className={faqOpen===index?'open':''} key={faq.id}><button onClick={()=>setFaqOpen(faqOpen===index?-1:index)}><span>{faq.question}</span><ChevronDown/></button><div><p>{faq.answer}</p></div></article>)}</div></div></section>

      <section className="cta-section"><div className="container cta-card"><div className="cta-grid"><div><span>{content.cta.eyebrow}</span><h2>{content.cta.title}</h2><p>{content.cta.description}</p><a className="button white" href={waLink(brand.whatsapp)} target="_blank" rel="noreferrer"><MessageCircle/>{content.cta.buttonLabel}</a></div><div className="cta-route"><div className="pin a"><MapPin/></div><div className="pin b"><MapPin/></div><div className="pin c"><MapPin/></div><BusFront/></div></div></div></section>
    </main>

    <footer><div className="container footer-grid"><div><Logo brand={brand} light/><p>{brand.tagline}. Solusi sewa bus dan elf untuk perjalanan wisata, keluarga, perusahaan, dan kebutuhan custom.</p><div className="social-pill">{brand.instagram}</div></div><div><h3>Navigasi</h3><button onClick={()=>scrollTo('armada')}>Armada</button><button onClick={()=>scrollTo('layanan')}>Layanan</button><button onClick={()=>scrollTo('tentang')}>Tentang Kami</button><button onClick={()=>scrollTo('faq')}>FAQ</button></div><div><h3>Hubungi Kami</h3><a href={`tel:${brand.phone}`}><Phone/>{brand.phone}</a><a href={`mailto:${brand.email}`}><Mail/>{brand.email}</a><span><MapPin/>{brand.address}</span></div><div className="footer-action"><h3>Siap merencanakan perjalanan?</h3><p>Kabari kami rute dan jumlah penumpang Anda.</p><a href={waLink(brand.whatsapp)} target="_blank" rel="noreferrer">Mulai konsultasi <ArrowRight/></a></div></div><div className="container copyright"><span>© {new Date().getFullYear()} {brand.name}. Hak cipta dilindungi.</span><a href="/cms">CMS Admin</a></div></footer>
  </div>;
}

function OpeningSequence({ brand, phase }) {
  return <div className={`site-intro ${phase}`} aria-hidden="true">
    <div className="intro-panel intro-panel-left"/>
    <div className="intro-panel intro-panel-right"/>
    <div className="intro-content">
      <div className="intro-logo"><span><BusFront/></span><strong>{brand?.name || '135 Trans'}</strong></div>
      <div className="intro-road"><i/><BusFront/><i/></div>
      <p>Menyiapkan perjalanan terbaik Anda</p>
      <div className="intro-progress"><span/></div>
    </div>
  </div>;
}

function SectionHead({ eyebrow, title, subtitle, light=false }) { return <div className={`section-head ${light?'light':''}`}><span>{eyebrow}</span><h2>{title}</h2><p>{subtitle}</p></div>; }

function CMSApp() {
  const [auth, setAuth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dashboard, setDashboard] = useState(null);
  const [active, setActive] = useState('overview');
  const [sidebar, setSidebar] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => { api('/api/admin/me').then(setAuth).catch(()=>{}).finally(()=>setLoading(false)); }, []);
  useEffect(() => { if (auth) loadDashboard(); }, [auth]);
  async function loadDashboard() { try { setDashboard(await api('/api/admin/dashboard')); } catch(err){setNotice(err.message);} }
  const adminApi = (url, options={}) => api(url, { ...options, headers: { ...(options.headers||{}), 'x-csrf-token': auth.csrfToken } });
  const flash = (message) => { setNotice(message); setTimeout(()=>setNotice(''),3500); };

  if (loading) return <div className="page-loader"><Loader2 className="spin"/><p>Memuat CMS…</p></div>;
  if (!auth) return <Login onLogin={setAuth}/>;
  if (!dashboard) return <div className="page-loader"><Loader2 className="spin"/><p>Menyiapkan dashboard…</p></div>;

  const navigation = [
    ['overview','Ringkasan',LayoutDashboard],['content','Identitas & Hero',Edit3],['fleet','Armada',BusFront],['features','Keunggulan',BadgeCheck],['areas','Area Layanan',MapPin],['testimonials','Ulasan',Quote],['faqs','FAQ',MessageCircle],['leads','Permintaan Sewa',Mail]
  ];
  async function logout(){await adminApi('/api/admin/logout',{method:'POST'});location.href='/cms';}
  function selectTab(id){setActive(id);setSidebar(false);}

  return <div className="cms-shell">
    {notice&&<div className="cms-notice">{notice}</div>}
    <aside className={`cms-sidebar ${sidebar?'open':''}`}><div className="cms-brand"><Logo brand={dashboard.content.brand}/><button onClick={()=>setSidebar(false)}><X/></button></div><span className="menu-label">MENU UTAMA</span><nav>{navigation.map(([id,label,Icon])=><button className={active===id?'active':''} key={id} onClick={()=>selectTab(id)}><Icon/>{label}{id==='leads'&&Number(dashboard.stats.new_leads)>0?<em>{dashboard.stats.new_leads}</em>:null}</button>)}</nav><div className="sidebar-bottom"><a href="/" target="_blank"><Eye/>Lihat website</a><button onClick={logout}><LogOut/>Keluar</button><div className="admin-card"><span><UserRound/></span><div><strong>{auth.user.username}</strong><small>Administrator</small></div></div></div></aside>
    <main className="cms-main"><header className="cms-topbar"><button className="cms-menu" onClick={()=>setSidebar(true)}><Menu/></button><div><h1>{navigation.find(([id])=>id===active)?.[1]}</h1><p>Kelola website 135 Trans dari satu tempat.</p></div><div className="topbar-actions"><a href="/" target="_blank"><Eye/>Preview</a><span><UserRound/></span></div></header>
      <div className="cms-page">
        {active==='overview'&&<Overview dashboard={dashboard} setActive={setActive}/>} 
        {active==='content'&&<ContentEditor initial={dashboard.content} adminApi={adminApi} onSaved={async()=>{await loadDashboard();flash('Konten website berhasil disimpan.');}}/>}
        {['fleet','features','areas','testimonials','faqs'].includes(active)&&<CollectionManager type={active} items={dashboard[active]} adminApi={adminApi} onChanged={async()=>{await loadDashboard();flash('Perubahan berhasil disimpan.');}}/>}
        {active==='leads'&&<LeadsManager leads={dashboard.inquiries} adminApi={adminApi} onChanged={loadDashboard}/>} 
      </div>
    </main>
  </div>;
}

function Login({onLogin}) {
  const [error,setError]=useState(''); const [busy,setBusy]=useState(false);
  async function submit(event){event.preventDefault();setBusy(true);setError('');try{const data=Object.fromEntries(new FormData(event.currentTarget));onLogin(await api('/api/admin/login',{method:'POST',body:JSON.stringify(data)}));}catch(err){setError(err.message);}finally{setBusy(false);}}
  return <div className="login-page"><div className="login-art"><div className="login-overlay"><Logo brand={{name:'135 Trans'}} light/><div><span className="eyebrow">CONTENT MANAGEMENT SYSTEM</span><h1>Kelola perjalanan digital bisnis Anda.</h1><p>Perbarui landing page, armada, area layanan, dan permintaan calon pelanggan dari satu dashboard.</p></div><small>Secure admin portal • 135 Trans</small></div></div><div className="login-panel"><form onSubmit={submit}><div className="login-icon"><LockKeyhole/></div><span className="eyebrow">SELAMAT DATANG</span><h2>Masuk ke CMS</h2><p>Gunakan akun administrator yang ada di konfigurasi deployment.</p>{error&&<div className="form-error">{error}</div>}<label>Username<input name="username" required autoComplete="username" placeholder="Masukkan username"/></label><label>Password<input name="password" required type="password" autoComplete="current-password" placeholder="Masukkan password"/></label><button className="button primary" disabled={busy}>{busy?<Loader2 className="spin"/>:<LockKeyhole/>}Masuk ke dashboard</button><a href="/">← Kembali ke website</a></form></div></div>;
}

function Overview({dashboard,setActive}) {
  const cards=[['Armada aktif',dashboard.stats.fleet,BusFront,'orange'],['Permintaan baru',dashboard.stats.new_leads,Mail,'green'],['Total permintaan',dashboard.stats.total_leads,ListChecks,'dark'],['Area layanan',dashboard.areas.filter(x=>x.active).length,MapPin,'blue']];
  return <><div className="welcome-banner"><div><span>CMS LINTAS 135</span><h2>Selamat datang kembali!</h2><p>Semua konten landing page dan calon pelanggan dapat dikelola dari sini.</p></div><a href="/" target="_blank">Lihat website <ArrowRight/></a></div><div className="metric-grid">{cards.map(([label,value,Icon,color])=><article key={label}><div className={`metric-icon ${color}`}><Icon/></div><div><span>{label}</span><strong>{value}</strong></div><small>Data terkini</small></article>)}</div><div className="overview-grid"><section className="cms-card"><div className="cms-card-head"><div><h3>Permintaan terbaru</h3><p>Lead yang baru masuk dari landing page.</p></div><button onClick={()=>setActive('leads')}>Lihat semua <ArrowRight/></button></div><div className="compact-leads">{dashboard.inquiries.slice(0,5).map(lead=><div key={lead.id}><span>{lead.name.slice(0,1)}</span><div><strong>{lead.name}</strong><small>{lead.destination} • {lead.passengers} orang</small></div><em className={`status ${lead.status}`}>{lead.status}</em></div>)}{dashboard.inquiries.length===0&&<Empty text="Belum ada permintaan masuk."/>}</div></section><section className="cms-card quick-panel"><div className="cms-card-head"><div><h3>Akses cepat</h3><p>Perbarui bagian penting website.</p></div></div><button onClick={()=>setActive('content')}><Edit3/><span><strong>Ubah hero</strong><small>Headline dan identitas</small></span><ChevronRight/></button><button onClick={()=>setActive('fleet')}><BusFront/><span><strong>Kelola armada</strong><small>Unit, harga, kapasitas</small></span><ChevronRight/></button><button onClick={()=>setActive('leads')}><Mail/><span><strong>Cek permintaan</strong><small>Follow-up calon pelanggan</small></span><ChevronRight/></button></section></div></>;
}

const input = (label,value,onChange,options={}) => <label className={options.wide?'wide':''}><span>{label}</span>{options.textarea?<textarea value={value||''} onChange={e=>onChange(e.target.value)} rows={options.rows||4}/>:<input type={options.type||'text'} value={value||''} onChange={e=>onChange(e.target.value)} placeholder={options.placeholder||''}/>}</label>;

const formatBytes = (bytes) => bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
const blobToDataUrl = (blob) => new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = () => reject(new Error('Gambar gagal dibaca.')); reader.readAsDataURL(blob); });

async function optimizeImage(file) {
  if (!['image/png','image/jpeg','image/webp'].includes(file.type)) throw new Error('Gunakan PNG, JPEG, atau WebP.');
  if (file.size > 12 * 1024 * 1024) throw new Error('File sumber maksimal 12 MB.');
  const bitmap = await createImageBitmap(file);
  try {
    const maxSide = 1920;
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    canvas.getContext('2d', { alpha: true }).drawImage(bitmap, 0, 0, width, height);
    const encode = (quality) => new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', quality));
    let output = await encode(.84);
    if (!output) throw new Error('Browser tidak dapat memproses gambar ini.');
    if (output.size > 2 * 1024 * 1024) output = await encode(.72);
    if (!output || output.size > 4 * 1024 * 1024) throw new Error('Hasil gambar masih terlalu besar. Coba file lain.');
    return { dataUrl: await blobToDataUrl(output), width, height, originalSize: file.size, outputSize: output.size };
  } finally { bitmap.close(); }
}

function ImageField({label,value,onChange}) {
  const [error,setError]=useState(''); const [processing,setProcessing]=useState(false); const [info,setInfo]=useState('');
  async function pick(event){const file=event.target.files?.[0];event.target.value='';if(!file)return;setProcessing(true);setError('');setInfo('');try{const result=await optimizeImage(file);onChange(result.dataUrl);setInfo(`${result.width}×${result.height}px • ${formatBytes(result.originalSize)} menjadi ${formatBytes(result.outputSize)}`);}catch(err){setError(err.message);}finally{setProcessing(false);}}
  return <div className="image-field wide"><span>{label}</span><div className={`image-upload ${processing?'processing':''}`}>{value?<img src={value} alt="Preview upload"/>:<div><ImagePlus/><p>Belum ada gambar</p></div>}<label aria-disabled={processing}>{processing?<Loader2 className="spin"/>:<Upload/>}{processing?'Mengoptimalkan…':'Ganti gambar'}<input disabled={processing} type="file" accept="image/png,image/jpeg,image/webp" onChange={pick}/></label></div>{error&&<small className="field-error">{error}</small>}{info&&<small className="field-success">Berhasil dioptimalkan: {info}</small>}<small>PNG, JPEG, atau WebP hingga 12 MB. Otomatis dikecilkan ke WebP maksimal 1920 px, lalu disimpan base64 di PostgreSQL.</small></div>;
}

function ContentEditor({initial,adminApi,onSaved}) {
  const [content,setContent]=useState(structuredClone(initial)); const [saving,setSaving]=useState(false);
  const setNested=(section,key,value)=>setContent(prev=>({...prev,[section]:{...prev[section],[key]:value}}));
  const setArrayItem=(section,index,key,value)=>setContent(prev=>({...prev,[section]:prev[section].map((item,i)=>i===index?{...item,[key]:value}:item)}));
  async function save(){setSaving(true);try{await adminApi('/api/admin/content',{method:'PUT',body:JSON.stringify(content)});await onSaved();}catch(err){alert(err.message);}finally{setSaving(false);}}
  return <div className="editor-layout"><div className="editor-main">
    <EditorSection title="Identitas bisnis" description="Informasi utama yang tampil di navigasi dan footer."><div className="form-grid">{input('Nama brand',content.brand.name,v=>setNested('brand','name',v))}{input('Tagline',content.brand.tagline,v=>setNested('brand','tagline',v))}{input('Nomor telepon',content.brand.phone,v=>setNested('brand','phone',v))}{input('Nomor WhatsApp',content.brand.whatsapp,v=>setNested('brand','whatsapp',v),{placeholder:'62812...'})}{input('Email',content.brand.email,v=>setNested('brand','email',v),{type:'email'})}{input('Alamat',content.brand.address,v=>setNested('brand','address',v))}{input('Instagram',content.brand.instagram,v=>setNested('brand','instagram',v))}</div></EditorSection>
    <EditorSection title="Hero landing page" description="Pesan pertama yang dilihat calon pelanggan."><div className="form-grid">{input('Eyebrow',content.hero.eyebrow,v=>setNested('hero','eyebrow',v))}{input('Judul utama',content.hero.title,v=>setNested('hero','title',v))}{input('Teks aksen',content.hero.accent,v=>setNested('hero','accent',v))}{input('Deskripsi',content.hero.description,v=>setNested('hero','description',v),{textarea:true,wide:true})}{input('Label tombol utama',content.hero.primaryLabel,v=>setNested('hero','primaryLabel',v))}{input('Label tombol kedua',content.hero.secondaryLabel,v=>setNested('hero','secondaryLabel',v))}{input('Alt gambar hero',content.hero.alt,v=>setNested('hero','alt',v),{wide:true})}<ImageField label="Gambar hero" value={content.hero.image} onChange={v=>setNested('hero','image',v)}/></div></EditorSection>
    <EditorSection title="Angka kepercayaan" description="Empat highlight singkat di bawah hero."><div className="repeat-grid">{content.stats.map((item,i)=><div className="repeat-card" key={i}><span>Statistik {i+1}</span>{input('Nilai',item.value,v=>setArrayItem('stats',i,'value',v))}{input('Label',item.label,v=>setArrayItem('stats',i,'label',v))}</div>)}</div></EditorSection>
    <EditorSection title="Alur pemesanan" description="Tahapan yang menjelaskan proses pemesanan."><div className="repeat-grid">{content.process.map((item,i)=><div className="repeat-card" key={i}><span>Langkah {i+1}</span>{input('Judul',item.title,v=>setArrayItem('process',i,'title',v))}{input('Penjelasan',item.text,v=>setArrayItem('process',i,'text',v),{textarea:true,rows:3})}</div>)}</div></EditorSection>
    <EditorSection title="Tentang & CTA" description="Narasi pembeda dan ajakan konsultasi."><div className="form-grid">{input('Label bagian tentang',content.about.eyebrow,v=>setNested('about','eyebrow',v))}{input('Judul tentang',content.about.title,v=>setNested('about','title',v))}{input('Deskripsi tentang',content.about.description,v=>setNested('about','description',v),{textarea:true,wide:true})}{input('Alt gambar tentang',content.about.alt,v=>setNested('about','alt',v),{wide:true})}<ImageField label="Gambar tentang" value={content.about.image} onChange={v=>setNested('about','image',v)}/>{input('Label CTA',content.cta.eyebrow,v=>setNested('cta','eyebrow',v))}{input('Judul CTA',content.cta.title,v=>setNested('cta','title',v),{wide:true})}{input('Deskripsi CTA',content.cta.description,v=>setNested('cta','description',v),{textarea:true,wide:true})}{input('Label tombol CTA',content.cta.buttonLabel,v=>setNested('cta','buttonLabel',v))}</div></EditorSection>
    {content.gallery?.length>0&&<EditorSection title="Galeri fasilitas" description="Foto aktual kenyamanan dan keselamatan armada."><div className="repeat-grid">{content.gallery.map((item,i)=><div className="repeat-card gallery-editor" key={i}><span>Foto {i+1}</span>{input('Judul',item.title,v=>setArrayItem('gallery',i,'title',v))}{input('Deskripsi',item.description,v=>setArrayItem('gallery',i,'description',v),{textarea:true,rows:3})}{input('Alt gambar',item.alt,v=>setArrayItem('gallery',i,'alt',v))}<ImageField label="Aset foto" value={item.image} onChange={v=>setArrayItem('gallery',i,'image',v)}/></div>)}</div></EditorSection>}
    <EditorSection title="SEO" description="Judul, deskripsi, dan topik utama pada hasil pencarian."><div className="form-grid">{input('Meta title',content.seo.title,v=>setNested('seo','title',v),{wide:true})}{input('Meta description',content.seo.description,v=>setNested('seo','description',v),{textarea:true,wide:true})}{input('Kata kunci/topik (pisahkan koma)',content.seo.keywords,v=>setNested('seo','keywords',v),{wide:true})}</div></EditorSection>
  </div><aside className="save-panel"><div><Settings/><h3>Publikasikan perubahan</h3><p>Perubahan langsung tampil di landing page setelah disimpan.</p><button className="button primary" onClick={save} disabled={saving}>{saving?<Loader2 className="spin"/>:<Save/>}Simpan semua</button><a href="/" target="_blank"><Eye/>Preview landing page</a></div></aside></div>;
}

function EditorSection({title,description,children}) {return <section className="cms-card editor-section"><div className="cms-card-head"><div><h3>{title}</h3><p>{description}</p></div></div>{children}</section>}

const collectionMeta={
  fleet:{title:'Armada',singular:'armada',icon:BusFront,fields:['name','category','capacity','price','description','features','imageData']},
  features:{title:'Keunggulan',singular:'keunggulan',icon:BadgeCheck,fields:['title','description','icon']},
  areas:{title:'Area Layanan',singular:'area layanan',icon:MapPin,fields:['name','description']},
  testimonials:{title:'Ulasan',singular:'ulasan',icon:Quote,fields:['name','role','quote','isSample']},
  faqs:{title:'FAQ',singular:'FAQ',icon:MessageCircle,fields:['question','answer']}
};
const blankItems={fleet:{name:'',category:'Bus Pariwisata',capacity:30,price:'',description:'',features:[],imageData:'',sortOrder:0,active:true},features:{title:'',description:'',icon:'star',sortOrder:0,active:true},areas:{name:'',description:'',sortOrder:0,active:true},testimonials:{name:'',role:'',quote:'',isSample:false,sortOrder:0,active:true},faqs:{question:'',answer:'',sortOrder:0,active:true}};

function CollectionManager({type,items,adminApi,onChanged}) {
  const meta=collectionMeta[type], Icon=meta.icon; const [editing,setEditing]=useState(null); const [search,setSearch]=useState('');
  const filtered=items.filter(item=>JSON.stringify(item).toLowerCase().includes(search.toLowerCase()));
  async function save(item){try{const url=item.id?`/api/admin/${type}/${item.id}`:`/api/admin/${type}`;await adminApi(url,{method:item.id?'PUT':'POST',body:JSON.stringify(item)});setEditing(null);await onChanged();}catch(err){alert(err.message);}}
  async function remove(item){if(!confirm(`Hapus ${meta.singular} ini?`))return;try{await adminApi(`/api/admin/${type}/${item.id}`,{method:'DELETE'});await onChanged();}catch(err){alert(err.message);}}
  return <><div className="collection-toolbar"><div className="cms-search"><Search/><input placeholder={`Cari ${meta.singular}…`} value={search} onChange={e=>setSearch(e.target.value)}/></div><button className="button primary" onClick={()=>setEditing(structuredClone(blankItems[type]))}><Plus/>Tambah {meta.singular}</button></div><div className="collection-grid">{filtered.map(item=><article className={`collection-card ${!item.active?'inactive':''}`} key={item.id}>{type==='fleet'&&<div className="collection-image"><img src={item.imageData} alt={item.name}/></div>}<div className="collection-body"><div className="collection-top"><span><Icon/>{item.category||item.role||(item.active?'Aktif':'Nonaktif')}</span><em>{item.active?'Aktif':'Nonaktif'}</em></div><h3>{item.name||item.title||item.question}</h3><p>{item.description||item.quote||item.answer}</p>{type==='fleet'&&<div className="collection-meta"><span><UsersRound/>{item.capacity} seat</span><strong>{item.price}</strong></div>}<div className="collection-actions"><button onClick={()=>setEditing(structuredClone(item))}><Edit3/>Edit</button><button className="danger" onClick={()=>remove(item)}><Trash2/>Hapus</button></div></div></article>)}{filtered.length===0&&<Empty text={`Belum ada ${meta.singular}.`}/>}</div>{editing&&<ItemModal type={type} item={editing} setItem={setEditing} onClose={()=>setEditing(null)} onSave={()=>save(editing)}/>}</>;
}

function ItemModal({type,item,setItem,onClose,onSave}) {
  const set=(key,value)=>setItem(prev=>({...prev,[key]:value}));
  return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose();}}><div className="modal"><div className="modal-head"><div><h2>{item.id?'Edit':'Tambah'} {collectionMeta[type].singular}</h2><p>Lengkapi informasi yang akan ditampilkan di landing page.</p></div><button onClick={onClose}><X/></button></div><div className="modal-body"><div className="form-grid">
    {type==='fleet'&&<>{input('Nama armada',item.name,v=>set('name',v))}{input('Kategori',item.category,v=>set('category',v))}{input('Kapasitas',item.capacity,v=>set('capacity',Number(v)),{type:'number'})}{input('Label harga',item.price,v=>set('price',v))}{input('Deskripsi',item.description,v=>set('description',v),{textarea:true,wide:true})}{input('Fasilitas (pisahkan koma)',item.features.join(', '),v=>set('features',v.split(',').map(x=>x.trim()).filter(Boolean)),{wide:true})}<ImageField label="Gambar armada" value={item.imageData} onChange={v=>set('imageData',v)}/></>}
    {type==='features'&&<>{input('Judul',item.title,v=>set('title',v))}<label><span>Ikon</span><select value={item.icon} onChange={e=>set('icon',e.target.value)}>{Object.keys(iconMap).map(x=><option key={x} value={x}>{x}</option>)}</select></label>{input('Deskripsi',item.description,v=>set('description',v),{textarea:true,wide:true})}</>}
    {type==='areas'&&<>{input('Nama area',item.name,v=>set('name',v),{wide:true})}{input('Deskripsi',item.description,v=>set('description',v),{textarea:true,wide:true})}</>}
    {type==='testimonials'&&<>{input('Nama',item.name,v=>set('name',v))}{input('Keterangan/peran',item.role,v=>set('role',v))}{input('Isi ulasan',item.quote,v=>set('quote',v),{textarea:true,wide:true})}<label className="check-label wide"><input type="checkbox" checked={item.isSample} onChange={e=>set('isSample',e.target.checked)}/><span>Tandai sebagai contoh ulasan</span></label></>}
    {type==='faqs'&&<>{input('Pertanyaan',item.question,v=>set('question',v),{wide:true})}{input('Jawaban',item.answer,v=>set('answer',v),{textarea:true,wide:true,rows:6})}</>}
    <label><span>Urutan</span><input type="number" value={item.sortOrder||0} onChange={e=>set('sortOrder',Number(e.target.value))}/></label><label className="check-label"><input type="checkbox" checked={item.active} onChange={e=>set('active',e.target.checked)}/><span>Tampilkan di website</span></label>
  </div></div><div className="modal-actions"><button onClick={onClose}>Batal</button><button className="button primary" onClick={onSave}><Save/>Simpan</button></div></div></div>;
}

function LeadsManager({leads,adminApi,onChanged}) {
  const [selected,setSelected]=useState(null); const [filter,setFilter]=useState('all');
  const shown=filter==='all'?leads:leads.filter(x=>x.status===filter);
  async function update(id,status){try{await adminApi(`/api/admin/inquiries/${id}`,{method:'PATCH',body:JSON.stringify({status})});await onChanged();setSelected(prev=>prev?{...prev,status}:prev);}catch(err){alert(err.message);}}
  return <><div className="lead-filters">{['all','new','contacted','booked','closed'].map(x=><button className={filter===x?'active':''} onClick={()=>setFilter(x)} key={x}>{x==='all'?'Semua':x}<span>{x==='all'?leads.length:leads.filter(l=>l.status===x).length}</span></button>)}</div><div className="cms-card table-wrap"><table><thead><tr><th>Pelanggan</th><th>Perjalanan</th><th>Tanggal</th><th>Status</th><th></th></tr></thead><tbody>{shown.map(lead=><tr key={lead.id}><td><strong>{lead.name}</strong><small>{lead.phone}</small></td><td><strong>{lead.destination}</strong><small>{lead.passengers} orang • {lead.vehicle||'Belum memilih armada'}</small></td><td>{lead.tripDate||'Fleksibel'}<small>{new Date(lead.createdAt).toLocaleDateString('id-ID')}</small></td><td><span className={`status ${lead.status}`}>{lead.status}</span></td><td><button className="table-action" onClick={()=>setSelected(lead)}><Eye/>Detail</button></td></tr>)}</tbody></table>{shown.length===0&&<Empty text="Tidak ada permintaan pada kategori ini."/>}</div>{selected&&<div className="modal-backdrop"><div className="modal lead-modal"><div className="modal-head"><div><h2>Detail Permintaan #{selected.id}</h2><p>Masuk {new Date(selected.createdAt).toLocaleString('id-ID')}</p></div><button onClick={()=>setSelected(null)}><X/></button></div><div className="lead-detail"><div><span>Nama</span><strong>{selected.name}</strong></div><div><span>WhatsApp</span><a href={waLink(selected.phone)} target="_blank" rel="noreferrer">{selected.phone}</a></div><div><span>Email</span><strong>{selected.email||'-'}</strong></div><div><span>Tujuan</span><strong>{selected.destination}</strong></div><div><span>Tanggal</span><strong>{selected.tripDate||'Fleksibel'}</strong></div><div><span>Penumpang</span><strong>{selected.passengers} orang</strong></div><div><span>Armada</span><strong>{selected.vehicle||'Belum memilih'}</strong></div><div className="wide"><span>Pesan</span><p>{selected.message||'Tidak ada pesan tambahan.'}</p></div><label className="wide"><span>Status tindak lanjut</span><select value={selected.status} onChange={e=>update(selected.id,e.target.value)}><option value="new">Baru</option><option value="contacted">Sudah dihubungi</option><option value="booked">Booking</option><option value="closed">Selesai/ditutup</option></select></label></div><div className="modal-actions"><button onClick={()=>setSelected(null)}>Tutup</button><a className="button primary" href={waLink(selected.phone,`Halo ${selected.name}, kami dari 135 Trans terkait perjalanan ke ${selected.destination}.`)} target="_blank" rel="noreferrer"><MessageCircle/>Hubungi WhatsApp</a></div></div></div>}</>;
}

function Empty({text}) {return <div className="empty-state"><Search/><p>{text}</p></div>}

const root=createRoot(document.getElementById('root'));
root.render(location.pathname.startsWith('/cms')?<CMSApp/>:<LandingPage/>);
