import { FormEvent, useEffect, useState } from 'react'
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { api, apiConfigured, AuthUser, CartItem, Medicine, Order, OrderStatus } from './api'
import { AuthProvider, useAuth } from './AuthContext'

const isOrderStatus = (value: string): value is OrderStatus =>
  new Set(['PLACED', 'CONFIRMED', 'PACKED', 'DISPATCHED', 'DELIVERED', 'CANCELLED']).has(value)
const localDemoEnabled = import.meta.env.DEV

function Logo({ compact = false }: { compact?: boolean }) {
  return <div className="brand">
    <span className="brand-mark" aria-hidden="true">
      <span />
    </span>
    {!compact && <span>Medi<span>Shop</span></span>}
  </div>
}

function Icon({ name }: { name: 'grid' | 'cart' | 'user' | 'orders' | 'logout' | 'search' | 'eye' | 'eyeOff' | 'plus' | 'back' }) {
  const paths: Record<string, JSX.Element> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
    cart: <><circle cx="9" cy="20" r="1"/><circle cx="19" cy="20" r="1"/><path d="M3 4h2l2.5 10.5a2 2 0 0 0 2 1.5h7.7a2 2 0 0 0 2-1.6L21 8H6"/></>,
    user: <><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></>,
    orders: <><path d="M6 3h12v18H6z"/><path d="M9 8h6M9 12h6M9 16h4"/></>,
    logout: <><path d="M10 17l5-5-5-5"/><path d="M15 12H3"/><path d="M14 3h7v18h-7"/></>,
    search: <><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></>,
    eye: <><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></>,
    eyeOff: <><path d="M3 3l18 18M10.5 6.2A9.7 9.7 0 0 1 12 6c6.5 0 10 6 10 6a18 18 0 0 1-2.1 2.8M6.2 6.2C3.5 8 2 12 2 12s3.5 6 10 6c1.5 0 2.8-.3 4-.7"/></>,
    plus: <><path d="M12 5v14M5 12h14"/></>,
    back: <><path d="M19 12H5M11 18l-6-6 6-6"/></>,
  }
  return <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>
}

function productArtwork(medicine: Medicine) {
  const palettes = [
    ['#e7f2eb', '#0b7752', '#d2e6d9'],
    ['#f4ebdc', '#a96f26', '#e7d4b5'],
    ['#e7edf4', '#456d91', '#d4e0ea'],
    ['#f2e8ef', '#965c83', '#e7d5e0'],
    ['#e9eee2', '#637a40', '#d8e2c9'],
  ]
  const [background, accent, pale] = palettes[(medicine.category?.id ?? medicine.id) % palettes.length]
  const label = medicine.name.replace(/[&<>"']/g, '').slice(0, 26)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 360"><rect width="480" height="360" rx="24" fill="${background}"/><circle cx="382" cy="82" r="95" fill="${pale}"/><circle cx="72" cy="310" r="90" fill="${pale}"/><ellipse cx="243" cy="305" rx="120" ry="17" fill="#163a2b" opacity=".12"/><path d="M142 112h196v167H142z" rx="12" fill="#fffdf8" stroke="#d3ddd6" stroke-width="3"/><path d="M142 112h196v44H142z" fill="${accent}"/><path d="M171 176h138v74H171z" rx="8" fill="${background}"/><path d="M193 210h94" stroke="${accent}" stroke-width="8" stroke-linecap="round"/><path d="M240 184v52" stroke="${accent}" stroke-width="8" stroke-linecap="round"/><rect x="202" y="78" width="76" height="34" rx="7" fill="#164b37"/><text x="240" y="137" text-anchor="middle" font-family="Arial,sans-serif" font-size="13" font-weight="700" letter-spacing="2" fill="white">MEDISHOP</text><text x="240" y="270" text-anchor="middle" font-family="Arial,sans-serif" font-size="16" font-weight="700" fill="#183c2c">${label}</text><text x="240" y="293" text-anchor="middle" font-family="Arial,sans-serif" font-size="10" letter-spacing="2" fill="#66736d">PHARMACY CARE</text><path d="M94 111c14-25 34-30 52-28M347 271c22 8 38 25 42 46" fill="none" stroke="${accent}" stroke-width="3" stroke-linecap="round" opacity=".5"/></svg>`
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`
}

function ProductImage({ medicine, className = '' }: { medicine: Medicine; className?: string }) {
  return <img
    className={className}
    src={medicine.imageUrl || productArtwork(medicine)}
    alt={`${medicine.name} product packaging`}
    loading="lazy"
    onError={event => {
      if (event.currentTarget.dataset.fallback) return
      event.currentTarget.dataset.fallback = 'true'
      event.currentTarget.src = productArtwork(medicine)
    }}
  />
}

function Landing() {
  const [demoOpen, setDemoOpen] = useState(false)
  const navigate = useNavigate()
  const { login } = useAuth()
  const [demoLoading, setDemoLoading] = useState<'ADMIN' | 'CUSTOMER' | null>(null)
  const [error, setError] = useState('')

  const demoLogin = async (role: 'ADMIN' | 'CUSTOMER') => {
    if (!localDemoEnabled) return
    setError('')
    setDemoLoading(role)
    try {
      const credentials = role === 'ADMIN'
        ? ['admin@medishop.local', 'Admin@123']
        : ['demo.customer@medishop.local', 'Customer@123']
      const auth = await login(credentials[0], credentials[1])
      if (auth.role !== role) throw new Error('The demo account has an unexpected role.')
      navigate(role === 'ADMIN' ? '/admin/dashboard' : '/medicines')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Demo login failed.')
    } finally {
      setDemoLoading(null)
    }
  }

  return <main className="landing">
    <nav className="landing-nav">
      <Logo />
      <div className="nav-actions">
        <button className="text-button" onClick={() => navigate('/login/customer')}>Login</button>
        <button className="button button-dark" onClick={() => navigate('/register')}>Register</button>
      </div>
    </nav>
    <p className="demo-safety-notice" role="note">
      <strong>Public demo only.</strong> Use fictional details; do not enter real personal, medical, prescription, address, or payment information. Checkout and delivery are simulated, and this site is not for medical advice or real pharmacy use.
    </p>
    <section className="hero">
      <div className="hero-copy">
        <h1>Everyday care,<br/><em>within reach.</em></h1>
        <p className="hero-lead">A pharmacy shopping demonstration for customers and an organized workspace for pharmacy teams.</p>
        <div className="hero-actions">
          {localDemoEnabled
            ? <button className="button button-primary" onClick={() => setDemoOpen(true)}>Explore Demo</button>
            : <button className="button button-primary" onClick={() => navigate('/register')}>Create customer account</button>}
          <button className="button button-outline" onClick={() => navigate('/medicines')}>Browse medicines</button>
        </div>
      </div>
      <div className="hero-visual" aria-label="MediShop pharmacy illustration">
        <div className="medical-ring ring-one" />
        <div className="medical-ring ring-two" />
        <div className="pharmacy-bottle bottle-one"><span>Rx</span><b>MediShop</b></div>
        <div className="pharmacy-box box-one"><span>Daily care</span></div>
        <div className="pharmacy-bottle bottle-two"><span>24</span><b>TABLETS</b></div>
        <div className="cross-tile"><span /></div>
      </div>
    </section>
    <section className="trust-strip">
      <div><strong>Sample catalog</strong><span>Example products for demonstration</span></div>
      <div><strong>Simulated checkout</strong><span>No real payment is processed</span></div>
      <div><strong>Order tracking</strong><span>Delivery steps are admin-managed demos</span></div>
    </section>
    {localDemoEnabled && demoOpen && <div className="modal-backdrop" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && setDemoOpen(false)}>
      <section className="demo-modal" role="dialog" aria-modal="true" aria-labelledby="demo-title">
        <button className="modal-close" onClick={() => setDemoOpen(false)} aria-label="Close demo panel">×</button>
        <p className="modal-kicker">Demo access</p>
        <h2 id="demo-title">Choose how you’d like to explore</h2>
        {error && <div className="alert error">{error}</div>}
        <div className="demo-grid">
          <article className="demo-card">
            <div className="demo-icon"><Icon name="grid"/></div>
            <h3>Administrator Dashboard</h3>
            <p>Manage medicines, inventory, categories, orders, reports, and pharmacy profiles.</p>
            <div className="credentials">
              <span>Email</span><strong>admin@medishop.local</strong>
              <span>Password</span><strong>Admin@123</strong>
            </div>
            <button className="button button-primary full" disabled={!!demoLoading} onClick={() => demoLogin('ADMIN')}>
              {demoLoading === 'ADMIN' ? 'Signing in…' : 'Continue as Admin'}
            </button>
          </article>
          <article className="demo-card">
            <div className="demo-icon customer"><Icon name="cart"/></div>
            <h3>Customer Shopping Experience</h3>
            <p>Browse products, shop securely, place test orders, and manage your profile.</p>
            <div className="credentials">
              <span>Email</span><strong>demo.customer@medishop.local</strong>
              <span>Password</span><strong>Customer@123</strong>
            </div>
            <button className="button button-outline full" disabled={!!demoLoading} onClick={() => demoLogin('CUSTOMER')}>
              {demoLoading === 'CUSTOMER' ? 'Signing in…' : 'Continue as Customer'}
            </button>
          </article>
        </div>
      </section>
    </div>}
  </main>
}

function PasswordField({ label, value, onChange, autoComplete, minLength }: {
  label: string
  value: string
  onChange: (v:string)=>void
  autoComplete?: string
  minLength?: number
}) {
  const [visible, setVisible] = useState(false)
  return <label className="field"><span>{label}</span>
    <div className="password-wrap">
      <input type={visible ? 'text' : 'password'} value={value} onChange={e => onChange(e.target.value)} autoComplete={autoComplete} minLength={minLength} maxLength={72} required />
      <button type="button" aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible(v => !v)}>
        <Icon name={visible ? 'eyeOff' : 'eye'} />
      </button>
    </div>
  </label>
}

function AuthPage({ mode }: { mode: 'admin' | 'customer' }) {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState(mode === 'admin' && localDemoEnabled ? 'admin@medishop.local' : '')
  const [password, setPassword] = useState(mode === 'admin' && localDemoEnabled ? 'Admin@123' : '')
  const [remember, setRemember] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (!email || !password) { setError('Enter both email and password.'); return }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setError('Enter a valid email address.'); return }
    setLoading(true)
    try {
      const auth = await login(email.trim(), password)
      if (mode === 'admin' && auth.role !== 'ADMIN') throw new Error('This account does not have administrator access.')
      if (mode === 'customer' && auth.role !== 'CUSTOMER') throw new Error('Please use the administrator login for this account.')
      navigate(auth.role === 'ADMIN' ? '/admin/dashboard' : '/medicines')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Login failed.')
    } finally {
      setLoading(false)
    }
  }

  return <main className="auth-page">
    <section className="auth-aside">
      <Logo />
      <div className="auth-art">
        <div className="cross-tile large"><span /></div>
        <div className="auth-bottle"><span>Care</span></div>
      </div>
      <p>Trusted care. Clear choices.</p>
    </section>
    <section className="auth-form-panel">
      <button className="back-link" onClick={() => navigate('/')}><Icon name="back"/> Back to website</button>
      <form className="auth-form" onSubmit={submit}>
        <p className="form-kicker">{mode === 'admin' ? 'Secure administration' : 'Welcome back'}</p>
        <h1>{mode === 'admin' ? 'Administrator login' : 'Customer login'}</h1>
        {!apiConfigured && <div className="alert error" role="alert">Account services are not connected yet. Please contact the site owner.</div>}
        {error && <div className="alert error">{error}</div>}
        <label className="field"><span>Email</span>
          <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" required />
        </label>
        <PasswordField label="Password" value={password} onChange={setPassword} autoComplete="current-password" />
        <label className="check-row"><input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} /> <span>Remember me</span></label>
        <button className="button button-primary full" disabled={loading || !apiConfigured}>
          {loading ? 'Signing in…' : mode === 'admin' ? 'Login as Administrator' : 'Login'}
        </button>
        {mode === 'customer' && <p className="auth-switch">New to MediShop? <button type="button" onClick={() => navigate('/register')}>Create an account</button></p>}
        {mode === 'admin' && localDemoEnabled && <div className="demo-credentials"><span>Local demo credentials</span><strong>admin@medishop.local</strong><strong>Admin@123</strong></div>}
      </form>
    </section>
  </main>
}

function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ fullName:'', email:'', phone:'', password:'', confirmPassword:'', address:'' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const set = (key:string, value:string) => setForm(prev => ({...prev, [key]: value}))
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (!apiConfigured) return
    if ([form.fullName, form.email, form.phone, form.password, form.confirmPassword].some(v => !v.trim())) {
      setError('Complete all required fields.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) { setError('Enter a valid email address.'); return }
    if (form.password.length < 8) { setError('Password must contain at least 8 characters.'); return }
    if (form.password.length > 72) { setError('Password must be 72 characters or fewer.'); return }
    if (form.password !== form.confirmPassword) { setError('Password and confirmation do not match.'); return }
    setLoading(true)
    try {
      await register({
        ...form,
        fullName: form.fullName.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        address: form.address.trim(),
      })
      navigate('/medicines')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Registration failed.')
    } finally {
      setLoading(false)
    }
  }
  return <main className="auth-page register-page">
    <section className="auth-aside"><Logo /><div className="auth-art"><div className="cross-tile large"><span /></div></div><p>Care begins with a simple account.</p></section>
    <section className="auth-form-panel">
      <button className="back-link" onClick={() => navigate('/')}><Icon name="back"/> Back to website</button>
      <form className="auth-form register-form" onSubmit={submit}>
        <p className="form-kicker">Create your account</p><h1>Join MediShop</h1>
        <p className="register-demo-note">Demo only: use fictional contact details. Do not enter real personal, medical, prescription, address, or payment information.</p>
        {!apiConfigured && <div className="alert error" role="alert">Account services are not connected yet. Please contact the site owner.</div>}
        {error && <div className="alert error" role="alert">{error}</div>}
        <label className="field"><span>Full name</span><input value={form.fullName} onChange={e=>set('fullName',e.target.value)} autoComplete="name" maxLength={160} required /></label>
        <div className="field-row">
          <label className="field"><span>Email</span><input type="email" value={form.email} onChange={e=>set('email',e.target.value)} autoComplete="email" autoCapitalize="none" maxLength={254} required /></label>
          <label className="field"><span>Phone number</span><input type="tel" value={form.phone} onChange={e=>set('phone',e.target.value)} autoComplete="tel" maxLength={40} required /></label>
        </div>
        <div className="field-row">
          <PasswordField label="Password" value={form.password} onChange={v=>set('password',v)} autoComplete="new-password" minLength={8} />
          <PasswordField label="Confirm password" value={form.confirmPassword} onChange={v=>set('confirmPassword',v)} autoComplete="new-password" minLength={8} />
        </div>
        <label className="field"><span>Address <small>(optional)</small></span><textarea value={form.address} onChange={e=>set('address',e.target.value)} autoComplete="street-address" maxLength={1000} placeholder="Use a fictional address if you add one." /></label>
        <button className="button button-primary full" disabled={loading || !apiConfigured}>{loading ? 'Creating account…' : 'Create account'}</button>
        <p className="auth-switch">Already have an account? <button type="button" onClick={() => navigate('/login/customer')}>Log in</button></p>
      </form>
    </section>
  </main>
}

function ProtectedRoute({ role, children }: { role: 'ADMIN'|'CUSTOMER'; children: JSX.Element }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="page-loading">Loading your workspace…</div>
  if (!user) return <Navigate to={role === 'ADMIN' ? '/login/admin' : '/login/customer'} replace />
  if (user.role !== role) return <Navigate to={user.role === 'ADMIN' ? '/admin/dashboard' : '/medicines'} replace />
  return children
}

function CustomerShell({ children }: { children: JSX.Element }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [cartCount, setCartCount] = useState(0)
  useEffect(() => {
    api<CartItem[]>('/api/cart').then(items => setCartCount(items.reduce((sum, item) => sum + item.quantity, 0))).catch(() => {})
  }, [children])
  return <div className="customer-shell">
    <header className="customer-header">
      <button className="brand-button" onClick={() => navigate('/medicines')}><Logo /></button>
      <nav>
        <button onClick={() => navigate('/medicines')}>Medicines</button>
        <button onClick={() => navigate('/orders')}>My Orders</button>
        <button onClick={() => navigate('/profile')}>My Profile</button>
      </nav>
      <div className="header-user">
        <button className="cart-button" onClick={() => navigate('/cart')} aria-label="Shopping cart"><Icon name="cart"/>{cartCount > 0 && <span>{cartCount}</span>}</button>
        <div className="avatar">{user?.fullName?.charAt(0) || 'C'}</div>
        <button className="icon-button" onClick={() => { logout(); navigate('/') }} aria-label="Logout"><Icon name="logout"/></button>
      </div>
    </header>
    {children}
  </div>
}

function CustomerMedicines() {
  const [medicines, setMedicines] = useState<Medicine[]>([])
  const [categories, setCategories] = useState<Array<{id:number;name:string}>>([])
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [message, setMessage] = useState('')
  const navigate = useNavigate()

  const load = async () => {
    try {
      const params = new URLSearchParams()
      if (query) params.set('query', query)
      if (category) params.set('categoryId', category)
      const [items, cats] = await Promise.all([
        api<Medicine[]>(`/api/medicines${params.size ? `?${params}` : ''}`),
        api<Array<{id:number;name:string}>>('/api/categories'),
      ])
      setMedicines(items)
      setCategories(cats)
    } catch (e) { setMessage(e instanceof Error ? e.message : 'Unable to load medicines.') }
  }
  useEffect(() => { load() }, [category])

  const add = async (medicine: Medicine) => {
    setMessage('')
    try {
      await api(`/api/cart/${medicine.id}`, { method:'POST', body: JSON.stringify({ quantity:1 }) })
      setMessage(`${medicine.name} was added to your cart.`)
    } catch (e) { setMessage(e instanceof Error ? e.message : 'Unable to add medicine.') }
  }

  return <main className="shop-main">
    <section className="shop-hero">
      <div><p>Pharmacy essentials</p><h1>Find the care you need.</h1></div>
      <form className="search-row" onSubmit={(e) => { e.preventDefault(); load() }}>
        <Icon name="search"/>
        <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search medicine or ingredient"/>
        <button className="button button-primary" type="submit">Search</button>
      </form>
    </section>
    {message && <div className={`alert ${message.includes('added') ? 'success' : 'error'}`}>{message}</div>}
    <div className="category-row">
      <button className={!category ? 'active' : ''} onClick={() => setCategory('')}>All products</button>
      {categories.map(cat => <button key={cat.id} className={category === String(cat.id) ? 'active' : ''} onClick={() => setCategory(String(cat.id))}>{cat.name}</button>)}
    </div>
    <section className="medicine-grid">
      {medicines.map(medicine => <article className="medicine-card" key={medicine.id}>
        <div className="medicine-image">
          <ProductImage medicine={medicine} />
          {medicine.prescriptionRequired && <span className="rx-label">Prescription</span>}
        </div>
        <div className="medicine-body">
          <span className="medicine-category">{medicine.category?.name || 'Medicine'}</span>
          <h3>{medicine.name}</h3>
          <p>{medicine.genericName}</p>
          <div className="medicine-foot">
            <strong>₹{medicine.sellingPrice}</strong>
            <button className="cart-add" onClick={() => add(medicine)} aria-label={`Add ${medicine.name} to cart`}><Icon name="plus"/></button>
          </div>
        </div>
      </article>)}
      {medicines.length === 0 && <div className="empty-state">No medicines match this search.</div>}
    </section>
  </main>
}

function CartPage() {
  const [items, setItems] = useState<CartItem[]>([])
  const [address, setAddress] = useState('')
  const [prescriptionVerified, setPrescriptionVerified] = useState(false)
  const [message, setMessage] = useState('')
  const [paymentOpen, setPaymentOpen] = useState(false)
  const [paying, setPaying] = useState(false)
  const navigate = useNavigate()
  const load = () => api<CartItem[]>('/api/cart').then(setItems).catch(e => setMessage(e.message))
  useEffect(() => { load() }, [])
  const update = async (item: CartItem, quantity: number) => {
    try { await api(`/api/cart/${item.medicine.id}`, { method:'POST', body: JSON.stringify({ quantity }) }); load() }
    catch (e) { setMessage(e instanceof Error ? e.message : 'Unable to update cart.') }
  }
  const remove = async (item: CartItem) => {
    await api(`/api/cart/${item.medicine.id}`, { method:'DELETE' }); load()
  }
  const checkout = async () => {
    setMessage('')
    setPaying(true)
    try {
      await api('/api/orders', {
        method:'POST',
        body: JSON.stringify({
          address,
          prescriptionVerified,
          paymentMode:'LOCAL_TEST',
          paymentApproved:true,
        }),
      })
      navigate('/orders')
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Test payment could not be completed.')
      setPaymentOpen(false)
    } finally {
      setPaying(false)
    }
  }
  const total = items.reduce((sum, item) => sum + item.medicine.sellingPrice * item.quantity, 0)
  const hasPrescription = items.some(item => item.medicine.prescriptionRequired)
  return <main className="content-main">
    <div className="page-heading"><div><p>Your selection</p><h1>Shopping cart</h1></div></div>
    {message && <div className="alert error">{message}</div>}
    <div className="cart-layout">
      <section className="cart-list">
        {items.map(item => <article className="cart-row" key={item.id}>
          <div className="cart-medicine"><div className="cart-thumb"><ProductImage medicine={item.medicine}/></div><div><h3>{item.medicine.name}</h3><p>{item.medicine.genericName}</p></div></div>
          <div className="quantity-control"><button onClick={() => update(item, item.quantity - 1)}>−</button><span>{item.quantity}</span><button onClick={() => update(item, item.quantity + 1)}>+</button></div>
          <strong>₹{item.medicine.sellingPrice * item.quantity}</strong>
          <button className="remove-button" onClick={() => remove(item)}>Remove</button>
        </article>)}
        {items.length === 0 && <div className="empty-state">Your cart is empty. <button onClick={() => navigate('/medicines')}>Browse medicines</button></div>}
      </section>
      <aside className="checkout-panel">
        <h2>Delivery & payment</h2>
        <label className="field"><span>Delivery address</span><textarea value={address} onChange={e=>setAddress(e.target.value)} placeholder="House, street, city, and postal code" /></label>
        {hasPrescription && <label className="check-row prescription-check"><input type="checkbox" checked={prescriptionVerified} onChange={e=>setPrescriptionVerified(e.target.checked)} /><span>I confirm that a valid prescription has been verified.</span></label>}
        <div className="total-row"><span>Test payment total</span><strong>₹{total}</strong></div>
        <button className="button button-primary full" disabled={items.length === 0} onClick={() => setPaymentOpen(true)}>Continue to test payment</button>
        <p className="secure-note">Local demo payment · No card details or real charge</p>
      </aside>
    </div>
    {paymentOpen && <div className="modal-backdrop" role="presentation" onMouseDown={e=>e.target===e.currentTarget&&!paying&&setPaymentOpen(false)}>
      <section className="payment-modal" role="dialog" aria-modal="true" aria-labelledby="test-payment-title">
        <div className="payment-symbol"><Icon name="orders"/></div>
        <h2 id="test-payment-title">Demo test payment</h2>
        <p>This local simulator marks the order as test-paid. It does not collect card details or make a real payment.</p>
        <div className="payment-total"><span>Order total</span><strong>₹{total}</strong></div>
        <div className="test-payment-note">Test mode · No money will be charged</div>
        <button className="button button-primary full" disabled={paying} onClick={checkout}>{paying ? 'Processing test payment…' : `Approve test payment · ₹${total}`}</button>
        <button className="payment-cancel" disabled={paying} onClick={()=>setPaymentOpen(false)}>Cancel and return to cart</button>
      </section>
    </div>}
  </main>
}

function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([])
  const [error, setError] = useState('')
  const [lastUpdated, setLastUpdated] = useState('')
  useEffect(() => {
    const load = () => api<Order[]>('/api/orders/my')
      .then(data => { setOrders(data); setError(''); setLastUpdated(new Date().toLocaleTimeString()) })
      .catch(e => setError(e.message))
    load()
    const interval = window.setInterval(load, 5000)
    return () => window.clearInterval(interval)
  }, [])
  return <main className="content-main">
    <div className="page-heading"><div><p>Order tracking · refreshes automatically</p><h1>My Orders</h1></div>{lastUpdated && <span className="live-update">Updated {lastUpdated}</span>}</div>
    {error && <div className="alert error">{error}</div>}
    <div className="orders-list">
      {orders.map(order => <article className="order-card" key={order.id}>
        <div className="order-summary">
          <div className="order-card-heading"><div><span>Order #MS-{order.id}</span><strong className={`status-pill status-${order.status.toLowerCase()}`}>{order.status.replace(/_/g, ' ')}</strong></div><span>{new Date(order.createdAt).toLocaleString()}</span></div>
          <div className="order-items">{order.items.map((item, index) => <p key={`${item.medicineId}-${index}`}>{item.quantity} × {item.medicineName} · ₹{item.unitPrice * item.quantity}</p>)}</div>
          <div className="order-details"><span>Delivery address</span><p>{order.deliveryAddress}</p><strong>Total ₹{order.totalAmount}</strong><span className="payment-badge">{order.paymentStatus.replace(/_/g, ' ')}</span></div>
          <div className="status-history" aria-label="Order status history">
            {order.statusHistory.map(event => <div className={`status-event ${event.status === 'CANCELLED' ? 'cancelled' : ''}`} key={`${event.status}-${event.changedAt}`}>
              <span className="status-event-dot" />
              <div><strong>{event.status.replace(/_/g, ' ')}</strong><time>{new Date(event.changedAt).toLocaleString()}</time></div>
            </div>)}
          </div>
        </div>
      </article>)}
      {orders.length === 0 && <div className="empty-state">You have no orders yet.</div>}
    </div>
  </main>
}

function ProfilePage() {
  const { user, refresh } = useAuth()
  const [form, setForm] = useState({
    fullName:user?.fullName || '',
    phone:'',
    address:'',
    age:'',
    medicalProblems:'',
    regularMedicines:'',
  })
  const [message, setMessage] = useState('')
  useEffect(() => {
    api<any>('/api/users/me').then(profile => setForm({
      fullName:profile.fullName || '',
      phone:profile.phone || '',
      address:profile.address || '',
      age:profile.age ? String(profile.age) : '',
      medicalProblems:profile.medicalProblems || '',
      regularMedicines:profile.regularMedicines || '',
    })).catch(e=>setMessage(e instanceof Error ? e.message : 'Unable to load your profile.'))
  }, [])
  const save = async (e:FormEvent) => {
    e.preventDefault()
    setMessage('')
    try {
      await api('/api/users/me', {
        method:'PUT',
        body:JSON.stringify({...form, age:form.age ? Number(form.age) : null}),
      })
      await refresh()
      setMessage('Profile updated successfully.')
    }
    catch(e){ setMessage(e instanceof Error ? e.message : 'Unable to update profile.') }
  }
  return <main className="content-main profile-main">
    <div className="page-heading"><div><p>Account settings</p><h1>My Profile</h1></div></div>
    <form className="profile-card" onSubmit={save}>
      <div className="profile-avatar">{user?.fullName?.charAt(0) || 'C'}</div>
      {message && <div className={`alert ${message.includes('success') ? 'success' : 'error'}`}>{message}</div>}
      <label className="field"><span>Full name</span><input value={form.fullName} onChange={e=>setForm({...form,fullName:e.target.value})}/></label>
      <label className="field"><span>Phone number</span><input value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></label>
      <label className="field"><span>Address</span><textarea value={form.address} onChange={e=>setForm({...form,address:e.target.value})}/></label>
      <label className="field"><span>Age</span><input type="number" min="1" max="120" value={form.age} onChange={e=>setForm({...form,age:e.target.value})} placeholder="Optional"/></label>
      <label className="field"><span>Medical problems</span><textarea value={form.medicalProblems} onChange={e=>setForm({...form,medicalProblems:e.target.value})} placeholder="Optional. Add any health conditions you want to note for yourself."/></label>
      <label className="field"><span>Medicines you take regularly</span><textarea value={form.regularMedicines} onChange={e=>setForm({...form,regularMedicines:e.target.value})} placeholder="Optional. List medicines you want to keep track of."/></label>
      <p className="health-privacy-note">Public demo only: enter fictional health details. Profile health fields are not shown in the admin customer list, but this site is not approved for real medical or personal data and is not medical advice.</p>
      <button className="button button-primary">Save profile</button>
    </form>
  </main>
}

function AdminShell({ children }: { children: JSX.Element }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const items = [
    ['Dashboard','grid','/admin/dashboard'],
    ['Medicines','grid','/admin/medicines'],
    ['Inventory','orders','/admin/inventory'],
    ['Categories','plus','/admin/categories'],
    ['Orders','cart','/admin/orders'],
    ['Customers','user','/admin/customers'],
    ['Profile','user','/admin/profile'],
  ] as const
  return <div className="admin-shell">
    <aside className={open ? 'admin-sidebar open' : 'admin-sidebar'}>
      <button className="brand-button" onClick={() => navigate('/admin/dashboard')}><Logo /></button>
      <nav>
        {items.map(([label, icon, path]) => <button key={path} onClick={() => { navigate(path); setOpen(false) }}><Icon name={icon as any}/><span>{label}</span></button>)}
      </nav>
      <button className="sidebar-logout" onClick={() => { logout(); navigate('/') }}><Icon name="logout"/><span>Logout</span></button>
    </aside>
    <div className="admin-main">
      <header className="admin-header">
        <button className="mobile-menu" onClick={() => setOpen(v=>!v)}>Menu</button>
        <div><strong>{user?.fullName}</strong><span>Administrator</span></div>
        <div className="avatar">{user?.fullName?.charAt(0) || 'A'}</div>
      </header>
      {children}
    </div>
  </div>
}

function AdminDashboard() {
  const [stats, setStats] = useState<Record<string, number>>({})
  const [error, setError] = useState('')
  const [lastUpdated, setLastUpdated] = useState('')
  useEffect(() => {
    const load = () => api<Record<string, number>>('/api/admin/dashboard')
      .then(data => { setStats(data); setError(''); setLastUpdated(new Date().toLocaleTimeString()) })
      .catch(e => setError(e.message))
    load()
    const interval = window.setInterval(load, 5000)
    return () => window.clearInterval(interval)
  }, [])
  return <main className="admin-content">
    <div className="admin-page-heading"><p>Overview{lastUpdated ? ` · Updated ${lastUpdated}` : ''}</p><h1>Good morning</h1></div>
    {error && <div className="alert error">{error}</div>}
    <section className="stat-grid">
      <article><span>Medicines</span><strong>{stats.medicineCount ?? 0}</strong><small>Catalog items</small></article>
      <article><span>Categories</span><strong>{stats.categoryCount ?? 0}</strong><small>Product groups</small></article>
      <article><span>Orders</span><strong>{stats.orderCount ?? 0}</strong><small>All orders</small></article>
      <article><span>Customers</span><strong>{stats.customerCount ?? 0}</strong><small>Registered accounts</small></article>
    </section>
    <section className="admin-panel">
      <div className="panel-heading"><h2>Quick actions</h2></div>
      <div className="quick-actions">
        <button onClick={() => location.assign('/admin/medicines')}><Icon name="plus"/><span>Add medicine</span></button>
        <button onClick={() => location.assign('/admin/orders')}><Icon name="orders"/><span>Review orders</span></button>
        <button onClick={() => location.assign('/admin/categories')}><Icon name="grid"/><span>Manage categories</span></button>
      </div>
    </section>
  </main>
}

function AdminMedicines() {
  const [medicines, setMedicines] = useState<Medicine[]>([])
  const [categories, setCategories] = useState<Array<{id:number;name:string}>>([])
  const [editing, setEditing] = useState<Medicine | null>(null)
  const [editorOpen, setEditorOpen] = useState(false)
  const [message, setMessage] = useState('')
  const blank: Medicine = { id:0,name:'',genericName:'',sellingPrice:0,stockQuantity:0,prescriptionRequired:false }
  const [form, setForm] = useState<Medicine>(blank)
  const load = () => Promise.all([api<Medicine[]>('/api/medicines'),api<Array<{id:number;name:string}>>('/api/categories')]).then(([m,c])=>{setMedicines(m);setCategories(c)}).catch(e=>setMessage(e.message))
  useEffect(() => { load() }, [])
  const openEdit = (medicine: Medicine) => { setEditing(medicine); setForm(medicine); setEditorOpen(true) }
  const openNew = () => { setEditing(null); setForm({...blank}); setEditorOpen(true) }
  const save = async (e:FormEvent) => {
    e.preventDefault()
    setMessage('')
    try {
      const payload = {...form, category: form.category?.id ? {id:form.category.id} : undefined}
      await api(editing ? `/api/admin/medicines/${editing.id}` : '/api/admin/medicines', { method:editing?'PUT':'POST', body:JSON.stringify(payload) })
      setEditing(null)
      setForm(blank)
      setEditorOpen(false)
      setMessage('Medicine saved successfully.')
      load()
    } catch(e){ setMessage(e instanceof Error ? e.message : 'Unable to save medicine.') }
  }
  const remove = async (id:number) => {
    try { await api(`/api/admin/medicines/${id}`, { method:'DELETE' }); load() } catch(e){ setMessage(e instanceof Error ? e.message : 'Unable to delete medicine.') }
  }
  const image = (file?: File) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setMessage('Choose an image file such as JPG, PNG, or WebP.')
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setMessage('Product images must be 2 MB or smaller.')
      return
    }
    setMessage('')
    const reader = new FileReader()
    reader.onload = () => setForm(prev => ({...prev,imageUrl:String(reader.result)}))
    reader.onerror = () => setMessage('The selected image could not be read. Please choose another file.')
    reader.readAsDataURL(file)
  }
  return <main className="admin-content">
    <div className="admin-page-heading with-action"><div><p>Catalog</p><h1>Medicines</h1></div><button className="button button-primary" onClick={openNew}><Icon name="plus"/> Add medicine</button></div>
    {message && <div className={`alert ${message.includes('successfully') ? 'success' : 'error'}`}>{message}</div>}
    <section className="admin-table-panel">
      <div className="table-wrap"><table>
        <thead><tr><th>Medicine</th><th>Category</th><th>Price</th><th>Stock</th><th>Expiry</th><th></th></tr></thead>
        <tbody>{medicines.map(m => <tr key={m.id}>
          <td><div className="medicine-table-name"><ProductImage medicine={m}/><div><strong>{m.name}</strong><span>{m.genericName}</span></div></div></td><td>{m.category?.name || '—'}</td><td>₹{m.sellingPrice}</td><td><span className={m.stockQuantity < 20 ? 'stock-low' : 'stock-ok'}>{m.stockQuantity}</span></td><td>{m.expiryDate || '—'}</td>
          <td><button className="table-edit" onClick={()=>openEdit(m)}>Edit</button><button className="table-delete" onClick={()=>remove(m.id)}>Delete</button></td>
        </tr>)}</tbody>
      </table></div>
    </section>
    {editorOpen && <section className="medicine-editor" aria-label="Medicine editor">
      <h2>{editing ? 'Edit medicine' : 'New medicine'}</h2>
      <form onSubmit={save}>
        <div className="editor-grid">
          <label className="field"><span>Medicine name</span><input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required /></label>
          <label className="field"><span>Generic name</span><input value={form.genericName} onChange={e=>setForm({...form,genericName:e.target.value})} /></label>
          <label className="field"><span>Category</span><select value={form.category?.id || ''} onChange={e=>setForm({...form,category:{id:Number(e.target.value),name:''}})}><option value="">Select category</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          <label className="field"><span>Purchase price</span><input type="number" step="0.01" value={form.purchasePrice ?? ''} onChange={e=>setForm({...form,purchasePrice:Number(e.target.value)})}/></label>
          <label className="field"><span>Selling price</span><input type="number" step="0.01" value={form.sellingPrice} onChange={e=>setForm({...form,sellingPrice:Number(e.target.value)})} required /></label>
          <label className="field"><span>Batch number</span><input value={form.batchNumber || ''} onChange={e=>setForm({...form,batchNumber:e.target.value})}/></label>
          <label className="field"><span>Manufacturing date</span><input type="date" value={form.manufacturingDate || ''} onChange={e=>setForm({...form,manufacturingDate:e.target.value})}/></label>
          <label className="field"><span>Expiry date</span><input type="date" value={form.expiryDate || ''} onChange={e=>setForm({...form,expiryDate:e.target.value})}/></label>
          <label className="field"><span>Stock quantity</span><input type="number" value={form.stockQuantity} onChange={e=>setForm({...form,stockQuantity:Number(e.target.value)})} required /></label>
          <label className="field upload-field"><span>Product image</span><input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={e=>image(e.target.files?.[0])}/><small>JPG, PNG, WebP or GIF · up to 2 MB</small></label>
        </div>
        <div className="product-image-preview">
          <ProductImage medicine={form}/>
          <div><strong>{form.imageUrl ? 'Uploaded product image' : 'Catalog artwork preview'}</strong><span>{form.imageUrl ? 'This image will appear in the customer catalog after saving.' : 'Upload a photo to replace this generated package artwork.'}</span></div>
          {form.imageUrl && <button type="button" className="table-delete" onClick={()=>setForm({...form,imageUrl:undefined})}>Remove image</button>}
        </div>
        <label className="check-row"><input type="checkbox" checked={form.prescriptionRequired} onChange={e=>setForm({...form,prescriptionRequired:e.target.checked})}/><span>Prescription required</span></label>
        <div className="editor-actions"><button type="button" className="button button-outline" onClick={()=>{setEditing(null);setForm(blank);setEditorOpen(false)}}>Cancel</button><button className="button button-primary">Save medicine</button></div>
      </form>
    </section>}
  </main>
}

function AdminInventory() {
  const [medicines,setMedicines]=useState<Medicine[]>([])
  const [error,setError]=useState('')
  useEffect(()=>{
    const load=()=>api<Medicine[]>('/api/medicines').then(data=>{setMedicines(data);setError('')}).catch(e=>setError(e.message))
    load()
    const interval=window.setInterval(load,5000)
    return ()=>window.clearInterval(interval)
  },[])
  return <main className="admin-content">
    <div className="admin-page-heading"><p>Stock control</p><h1>Inventory</h1></div>
    {error&&<div className="alert error">{error}</div>}
    <section className="admin-table-panel"><div className="table-wrap"><table><thead><tr><th>Medicine</th><th>Batch</th><th>Stock</th><th>Expiry</th><th>Status</th></tr></thead><tbody>
      {medicines.map(m=>{const expired=m.expiryDate?new Date(m.expiryDate)<new Date():false;return <tr key={m.id}><td><strong>{m.name}</strong><span>{m.genericName}</span></td><td>{m.batchNumber||'—'}</td><td>{m.stockQuantity}</td><td>{m.expiryDate||'—'}</td><td><span className={expired?'stock-low':m.stockQuantity<20?'stock-low':'stock-ok'}>{expired?'Expired':m.stockQuantity<20?'Low stock':'In stock'}</span></td></tr>})}
    </tbody></table></div></section>
  </main>
}

function AdminCategories() {
  const [categories,setCategories]=useState<Array<{id:number;name:string}>>([])
  const [name,setName]=useState('')
  const [message,setMessage]=useState('')
  const load=()=>api<Array<{id:number;name:string}>>('/api/categories').then(setCategories)
  useEffect(()=>{load().catch(e=>setMessage(e.message))},[])
  const add=async(e:FormEvent)=>{e.preventDefault();try{await api('/api/admin/categories',{method:'POST',body:JSON.stringify({name})});setName('');setMessage('Category added.');load()}catch(e){setMessage(e instanceof Error?e.message:'Unable to add category.')}}
  return <main className="admin-content">
    <div className="admin-page-heading"><p>Catalog organization</p><h1>Categories</h1></div>
    {message&&<div className="alert success">{message}</div>}
    <section className="category-admin-layout">
      <form className="category-form" onSubmit={add}><label className="field"><span>Category name</span><input value={name} onChange={e=>setName(e.target.value)} required/></label><button className="button button-primary">Add category</button></form>
      <div className="category-list">{categories.map(c=><article key={c.id}><span>{c.name}</span><strong>{c.id}</strong></article>)}</div>
    </section>
  </main>
}

function AdminOrders() {
  const [orders,setOrders]=useState<Order[]>([])
  const [message,setMessage]=useState('')
  const [updatingId,setUpdatingId]=useState<number|null>(null)
  const [lastUpdated,setLastUpdated]=useState('')
  const load=()=>api<Order[]>('/api/admin/orders')
    .then(data=>{setOrders(data);setMessage('');setLastUpdated(new Date().toLocaleTimeString())})
    .catch(e=>setMessage(e.message))
  useEffect(()=>{
    load()
    const interval=window.setInterval(load,5000)
    return ()=>window.clearInterval(interval)
  },[])
  const nextStatuses:Record<OrderStatus,OrderStatus[]>={PLACED:['CONFIRMED','CANCELLED'],CONFIRMED:['PACKED','CANCELLED'],PACKED:['DISPATCHED'],DISPATCHED:['DELIVERED'],DELIVERED:[],CANCELLED:[]}
  const update=async(order:Order,status:OrderStatus)=>{
    setUpdatingId(order.id)
    try {
      await api(`/api/admin/orders/${order.id}/status`,{method:'PUT',body:JSON.stringify({status})})
      await load()
      setMessage(`Order MS-${order.id} updated to ${status.replace(/_/g,' ')}.`)
    } catch(e) { setMessage(e instanceof Error?e.message:'Unable to update order.') }
    finally { setUpdatingId(null) }
  }
  return <main className="admin-content">
    <div className="admin-page-heading"><p>Fulfillment · auto-refreshes every 5 seconds{lastUpdated ? ` · Updated ${lastUpdated}` : ''}</p><h1>Customer orders</h1></div>
    {message&&<div className={`alert ${message.startsWith('Order MS-')?'success':'error'}`} role="status">{message}</div>}
    <section className="admin-orders-grid">{orders.map(order=><article key={order.id}>
      <div className="order-admin-top"><strong>MS-{order.id}</strong><span className={`status-pill status-${order.status.toLowerCase()}`}>{order.status.replace(/_/g,' ')}</span></div>
      <p className="admin-order-customer"><strong>{order.customerName}</strong> · {order.customerEmail}</p>
      <ul className="admin-order-items">{order.items.map((item,index)=><li key={`${item.medicineId}-${index}`}>{item.quantity} × {item.medicineName} <span>₹{item.unitPrice * item.quantity}</span></li>)}</ul>
      <p className="admin-order-total">Total ₹{order.totalAmount} · {order.paymentStatus.replace(/_/g,' ')}</p>
      <p className="admin-order-address"><strong>Deliver to</strong><br/>{order.deliveryAddress}</p>
      {order.statusHistory.length>0&&<div className="admin-order-status-history">{order.statusHistory.map(event=><span className={`status-pill status-${event.status.toLowerCase()}`} key={`${event.status}-${event.changedAt}`} title={new Date(event.changedAt).toLocaleString()}>{event.status.replace(/_/g,' ')}</span>)}</div>}
      {nextStatuses[order.status].length>0
        ? <label className="order-status-control"><span>Next action</span><select value="" disabled={updatingId===order.id} onChange={e=>{if(isOrderStatus(e.target.value)) update(order,e.target.value)}}><option value="">Choose status update</option>{nextStatuses[order.status].map(status=><option key={status} value={status}>{status==='CANCELLED'?'Cancel order':`Mark ${status.toLowerCase()}`}</option>)}</select></label>
        : <p className="order-complete-label">{order.status==='CANCELLED'?'Order cancelled and stock restored.':'Order delivered.'}</p>}
    </article>)}
      {orders.length===0&&<div className="empty-state">New customer orders will appear here as soon as checkout is complete.</div>}
    </section>
  </main>
}

function AdminCustomers() {
  const [customers,setCustomers]=useState<any[]>([])
  useEffect(()=>{api<any[]>('/api/admin/customers').then(setCustomers).catch(()=>{})},[])
  return <main className="admin-content"><div className="admin-page-heading"><p>Accounts</p><h1>Customers</h1></div><section className="admin-table-panel"><div className="table-wrap"><table><thead><tr><th>Customer</th><th>Email</th><th>Phone</th><th>Status</th></tr></thead><tbody>{customers.map(c=><tr key={c.id}><td><strong>{c.fullName}</strong></td><td>{c.email}</td><td>{c.phone||'—'}</td><td><span className="stock-ok">{c.enabled?'Active':'Disabled'}</span></td></tr>)}</tbody></table></div></section></main>
}

function AdminProfile() {
  const {user,refresh}=useAuth()
  const [form,setForm]=useState({fullName:user?.fullName||'',phone:'',address:''})
  const [message,setMessage]=useState('')
  useEffect(()=>{api<any>('/api/admin/profile').then(p=>setForm({fullName:p.fullName||'',phone:p.phone||'',address:p.address||''}))},[])
  const save=async(e:FormEvent)=>{e.preventDefault();try{await api('/api/admin/profile',{method:'PUT',body:JSON.stringify(form)});await refresh();setMessage('Profile updated successfully.')}catch(e){setMessage(e instanceof Error?e.message:'Unable to update profile.')}}
  return <main className="admin-content"><div className="admin-page-heading"><p>Account settings</p><h1>Admin profile</h1></div><form className="profile-card admin-profile" onSubmit={save}>{message&&<div className="alert success">{message}</div>}<label className="field"><span>Full name</span><input value={form.fullName} onChange={e=>setForm({...form,fullName:e.target.value})}/></label><label className="field"><span>Phone</span><input value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></label><label className="field"><span>Address</span><textarea value={form.address} onChange={e=>setForm({...form,address:e.target.value})}/></label><button className="button button-primary">Save profile</button></form></main>
}

function AppRoutes() {
  return <Routes>
    <Route path="/" element={<Landing/>}/>
    <Route path="/login/admin" element={<AuthPage mode="admin"/>}/>
    <Route path="/login/customer" element={<AuthPage mode="customer"/>}/>
    <Route path="/login" element={<Navigate to="/login/customer" replace/>}/>
    <Route path="/register" element={<RegisterPage/>}/>
    <Route path="/medicines" element={<ProtectedRoute role="CUSTOMER"><CustomerShell><CustomerMedicines/></CustomerShell></ProtectedRoute>}/>
    <Route path="/cart" element={<ProtectedRoute role="CUSTOMER"><CustomerShell><CartPage/></CustomerShell></ProtectedRoute>}/>
    <Route path="/orders" element={<ProtectedRoute role="CUSTOMER"><CustomerShell><OrdersPage/></CustomerShell></ProtectedRoute>}/>
    <Route path="/profile" element={<ProtectedRoute role="CUSTOMER"><CustomerShell><ProfilePage/></CustomerShell></ProtectedRoute>}/>
    <Route path="/admin/dashboard" element={<ProtectedRoute role="ADMIN"><AdminShell><AdminDashboard/></AdminShell></ProtectedRoute>}/>
    <Route path="/admin/medicines" element={<ProtectedRoute role="ADMIN"><AdminShell><AdminMedicines/></AdminShell></ProtectedRoute>}/>
    <Route path="/admin/inventory" element={<ProtectedRoute role="ADMIN"><AdminShell><AdminInventory/></AdminShell></ProtectedRoute>}/>
    <Route path="/admin/categories" element={<ProtectedRoute role="ADMIN"><AdminShell><AdminCategories/></AdminShell></ProtectedRoute>}/>
    <Route path="/admin/orders" element={<ProtectedRoute role="ADMIN"><AdminShell><AdminOrders/></AdminShell></ProtectedRoute>}/>
    <Route path="/admin/customers" element={<ProtectedRoute role="ADMIN"><AdminShell><AdminCustomers/></AdminShell></ProtectedRoute>}/>
    <Route path="/admin/profile" element={<ProtectedRoute role="ADMIN"><AdminShell><AdminProfile/></AdminShell></ProtectedRoute>}/>
    <Route path="*" element={<Navigate to="/" replace/>}/>
  </Routes>
}

export default function App() {
  return <AuthProvider><AppRoutes/></AuthProvider>
}
