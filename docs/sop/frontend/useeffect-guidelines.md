# useEffect Usage Guidelines

**Version:** 1.0.0\n**Owner:** Frontend Engineering Team\n**Status:** 🔴 **Strictly Enforced**


---

## 🎯 Core Philosophy

> **"useEffect is for synchronizing with external systems — NOT for controlling data flow."**

Jika kamu menggunakan `useEffect` untuk memanipulasi data yang sudah kamu miliki (props/state), kamu sedang melawan *React Data Flow*.

* **Render Phase:** Murni kalkulasi matematik (Input $\to$ Output).
* **Commit Phase:** DOM update.
* **Passive Effect:** Sinkronisasi side-effect (API, Subscriptions, DOM manipulation).


---

## 🔥 The 5 Golden Rules (The "Don'ts")

### Rule 1: ❌ No Derived State

Jangan membuat state baru jika nilainya bisa dihitung dari state/props yang sudah ada.

**🔴 BAD (Redundant State & Renders)**

```javascript

const [firstName, setFirstName] = useState('John');
const [lastName, setLastName] = useState('Doe');
const [fullName, setFullName] = useState(''); // 🚩 Redundant

// Menyebabkan 2x render: 1 saat nama berubah, 1 lagi saat effect jalan

useEffect(() => {
  setFullName(`${firstName} ${lastName}`);
}, [firstName, lastName]);
```

**✅ GOOD (Compute in Render)**

```javascript
// 0 Cost, run saat render, single source of truth

const fullName = `${firstName} ${lastName}`; 
```


---

### Rule 2: ❌ No State-to-State Synchronization

Jangan gunakan effect untuk mendeteksi perubahan state A lalu mengupdate state B. Ini membuat kode sulit ditelusuri (*spaghetti logic*).

**🔴 BAD (Chain Reaction)**

```javascript

useEffect(() => {
  if (props.isOpen) {
    setInternalVisible(true); // 🚩 Memicu render loop
  }
}, [props.isOpen]);
```

**✅ GOOD (Direct or Derived)**

```javascript
// Opsi A: Gunakan prop langsung

const isVisible = props.isOpen;

// Opsi B: Jika butuh reset state saat prop berubah, gunakan `key` di parent
// <MyComponent key={userId} /> -> State internal akan reset otomatis
```


---

### Rule 3: ❌ No Business Logic Inside useEffect

Effect bukan tempat untuk `if-else` logic yang kompleks.

**🔴 BAD (Hidden Logic)**

```javascript

useEffect(() => {
  // Logic bisnis tersembunyi di effect
  if (cart.length > 0 && user.isPremium && !hasDiscount) {
    applyDiscount();
  }
}, [cart, user, hasDiscount]);
```

**✅ GOOD (Action Driven)**

```javascript
// Pindahkan logic ke tempat action terjadi (Event Handler)
const addToCart = (item) => {
  const newCart = [...cart, item];
  setCart(newCart);
  
  // Logic dijalankan saat user berinteraksi, bukan "mengawasi" perubahan data
  if (user.isPremium) {
     applyDiscount();
  }
}
```


---

### Rule 4: ❌ No useEffect for User Events

Jangan men-trigger API call atau navigasi berdasarkan perubahan state boolean.

**🔴 BAD (Flag-based Logic)**

```javascript

const [isSubmitted, setIsSubmitted] = useState(false);

useEffect(() => {
  if (isSubmitted) {
    postData(formData).then(() => navigate('/success'));
    setIsSubmitted(false); // Reset flag
  }
}, [isSubmitted]); // 🚩 Aneh dan berputar-putar
```

**✅ GOOD (Event Handler)**

```javascript

const handleSubmit = async () => {
  await postData(formData);
  navigate('/success');
}
```


---

### Rule 5: ❌ No Fetch Without Cleanup (Race Conditions)

Fetch di `useEffect` tanpa cleanup akan menyebabkan bug saat user berpindah halaman dengan cepat atau request lambat (*Race Condition*).

**🔴 BAD (Memory Leak & Data Race)**

```javascript

useEffect(() => {
  api.getUser(id).then(setUser);
}, [id]);
// Jika id berubah dari 1 -> 2 -> 3 dengan cepat, response id 1 
// mungkin tiba terakhir dan menimpa data id 3.
```

**✅ GOOD (AbortController / Ignore Pattern)**

```javascript

useEffect(() => {
  let ignore = false;

  async function startFetching() {
    const json = await api.getUser(id);
    if (!ignore) {
      setUser(json);
    }
  }

  startFetching();

  // Cleanup function jalan sebelum effect berikutnya atau saat unmount
  return () => {
    ignore = true;
  };
}, [id]);
```

*(Catatan: Sangat disarankan menggunakan Async Server / React Query / SWR / TanStack Query daripada manual fetch)*


---

## ✅ Allowed Use Cases (The "Dos")

Hanya gunakan `useEffect` untuk skenario berikut:

| Scenario | Contoh Kode |
|----|----|
| **Browser API** | Sync `document.title`, `localstorage`, `window.matchMedia` |
| **External Widgets** | Inisialisasi Google Maps, D3.js, Video Player |
| **Subscriptions** | `window.addEventListener('resize')`, WebSocket connect |
| **Analytics** | Tracking PageView saat component mount |


---

## 🚨 The "Red Zone" (Common Bugs)

### 1️⃣ The Object Dependency Trap

**Masalah:** Object `{ id: 1 }` adalah referensi baru setiap render.

```javascript
// 🚫 DILARANG

const options = { id: 1 }; // Object baru tiap render

useEffect(() => doSomething(), [options]); // Loop infinite
```

**Solusi:** Bungkus object dengan `useMemo` atau keluarkan dari component.

### 2️⃣ Stale Closure

**Masalah:** Effect "mengingat" variabel versi lama.

```javascript

useEffect(() => {
  const timer = setInterval(() => {
    console.log(count); // Selalu print nilai awal (misal: 0)
  }, 1000);
  return () => clearInterval(timer);
}, []); // Dependency kosong = closure lama
```

### 3️⃣ Potensial Infinite

**Masalah:** Browser crashes karena terjadi loop berulang

```javascript
const [counter, setCounter] = useState(0)

useEffect(() => {
  setCounter(counter + 1) // 🚩 Potensial infinite
}, [counter])
```

**Solusi 2 dan 3:** Gunakan functional update `setCount(current => current + 1)` atau masukkan dependency yang benar.


---

## 🚨 The "Reject" Criteria

Reviewer **wajib** menolak PR jika ditemukan hal berikut tanpa justifikasi teknis yang kuat:


1. **Chain Reaction:** useEffect yang mengubah state, yang kemudian memicu useEffect lain.
2. **Missing Cleanups:** Tidak ada removeEventListener, clearInterval, atau cancel flag.
3. **Inconsistent Dependencies:** Menggunakan linter-disable (eslint-disable-next-line) untuk menyembunyikan dependency yang hilang.
4. **Invisible Logic:** Logika bisnis yang "tersembunyi" di dalam effect sehingga sulit di-trace urutan eksekusinya.
5. **Biar cepet dan gampang:** Rejected

Setiap Pull Request yang mengandung `useEffect` **WAJIB** lolos pertanyaan ini:


1. **Necessity Check:** Apakah ini bisa dipindahkan ke *Event Handler*?
2. **Redundancy Check:** Apakah ini bisa dihitung langsung saat render (`derived state`)?
3. **Safety Check:** Apakah ada *Cleanup Function* (untuk listener/timer/fetch)?
4. **Stability Check:** Apakah dependency array sudah benar (tidak ada object literal/fungsi tanpa useCallback)?

> **Team Policy:** "Jika kamu memiliki lebih dari **2 useEffect** dalam satu komponen, pertimbangkan untuk membuat Custom Hook (misal: `useChatConnection`) atau refactor komponen tersebut."

\

