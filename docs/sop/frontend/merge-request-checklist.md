# Merge Request Checklist

**Version:** 1.0.0\n**Owner:** Frontend Engineering Team\n**Status:** 🔴 **Strictly Enforced**


---

> Pepatah bilang “Ada banyak jalan menuju roma.”

Tahan dulu, ini benar. Tapi engineering bukan soal sampai di Roma. Engineering soal memastikan semua orang bisa sampai di Roma, lewat jalan yang sama, tanpa tersesat, tanpa bikin peta baru setiap minggu.

## 🧠 Engineering Mindset: The "Why" Before "How"

Kita bukan sekadar "tukang coding". kita adalah *problem solvers*. Setiap baris kode adalah liabilitas (beban), bukan aset. Aset adalah **fungsionalitas yang stabil**.

### 3 Pilar Utama:


1. **Maintainability > Cleverness** Kode yang sulit dibaca adalah *technical debt\**. Tulislah kode seolah-olah orang yang akan me-maintain-nya tidak punya konteks apa pun selain apa yang kamu tulis hari ini.
2. **Predictability** Sistem harus pasti. 1 + 1 harus selalu menghasilkan 2. Tidak ada kata "magic".
3. **User-Centric Engineering** Kode rapi tidak berguna jika UX-nya buruk. Performa (speed) adalah fitur utama, bukan tambahan.

*\*konsekuensi jangka panjang dari pengambilan jalan pintas dalam development*


---

# 📋 Code of Conduct & Best Practices

## #1️⃣ Naming Convention: The "No Context Needed" Rule

Nama variabel/fungsi adalah dokumentasi terbaik. Jika kamu butuh komentar untuk menjelaskan nama variabel, berarti namanya salah.

**Rules:**

* **Boolean:** Wajib prefix `is`, `has`, `can`, `should`, `did`.
* **Arrays:** Wajib Plural (`users`, `items`) atau suffix `List` (`userList`).
* **Functions:** Wajib Verb + Noun (`getUser`, `calculateTotal`, `handleSubmit`).
* **Event Props:** `on[Event]` (contoh: `onClick`).
* **Event Handlers:** `handle[Event]` (contoh: `handleClick`).

**❌ Bad (Ambigu & Malas)**

```typescript
const d = new Date(); // d apa?
const res = await api.get(); // res apa?
const flag = true; // flag untuk apa?
const list = data.map(val => val.name); // generic naming
const safe = (v: string) => v || ''; // safe apa? String? Number?
```

**✅ Good (Intentional)**

```typescript
const transactionDate = new Date();
const userProfileResponse = await api.getUserProfile();
const isEmailVerified = true;
const userNames = users.map(user => user.name);
const stringParse = (value: unknown) => String(value ?? '')
```

> **Self Check:** *Jika variabel ini saya pindahkan ke file lain tanpa konteks, apakah saya masih tahu isinya apa?*


---

## #2️⃣ Separation of Concern: UI ≠ Logic

Komponen UI bodoh (*dumb*). Logic pintar (*smart*). Jangan mencampur keduanya.

**Rules:**

* **UI Component:** Hanya terima props dan render HTML/Styling.
* **Custom Hooks / Services:** Menangani *fetching*, *computation*, dan *side-effects*.
* **Server Components:** Menangani *heavy lifting* data fetching (di Next.js/React Server Components).

**❌ Bad (Spaghetti Code)**

```tsx
// Component melakukan fetch, transform data, dan render sekaligus

function UserProfile({ id }) {
  const [data, setData] = useState(null);
  
  useEffect(() => {
    fetch(`/api/users/${id}`).then(res => res.json()).then(d => {
       const fixed = { ...d, name: d.first + ' ' + d.last }; // Business logic bocor di UI
       setData(fixed);
    });
  }, [id]);

  if (!data) return <div>Loading...</div>;
  return <div>{data.name}</div>;
}
```

**✅ Good (Clean Architecture)**

```tsx
// 1. Logic dipindah ke Hook/Service

function useUserProfile(userId: string) {
  return useQuery({
    queryKey: ['user', userId],
    queryFn: () => userService.getUser(userId),
    select: (user) => ({ ...user, fullName: `${user.first} ${user.last}` }) // Logic transformasi di sini
  });
}

// 2. Component bersih, fokus presentasi

function UserProfile({ id }: { id: string }) {
  const { data: user, isLoading } = useUserProfile(id);

  if (isLoading) return <ProfileSkeleton />;
  return <div className="text-xl font-bold">{user?.fullName}</div>;
}
```

> **Self Check:** *Apakah file ini punya lebih dari satu alasan untuk berubah (misal: UI berubah DAN logika API berubah)? Jika ya, split it.*


---

## #3️⃣ Reusability: AHA over DRY

*Don't Repeat Yourself* (DRY) itu bagus, tapi **Avoid Hasty Abstractions** (AHA) lebih penting. Jangan memaksakan *reuse* jika konteksnya berbeda.

**Rules:**

* **Rule of Three:** Jangan refactor menjadi reusable component sebelum kode yang sama muncul 3 kali.
* **Composition over Configuration:** Daripada membuat satu komponen dengan 20 props (God Component), gunakan *composition* (`children` atau *slots*).

**❌ Bad (The "God" Component)**

```tsx
// Terlalu banyak prop flags untuk mengatur variasi
<Button 
  text="Submit" 
  isPrimary 
  withIcon 
  iconName="arrow" 
  redMode 
  disabledButVisible 
/>
```

**✅ Good (Composition)**

```tsx
<Button variant="primary">
  <Icon name="arrow" />
  <span>Submit</span>
</Button>
```

> **Self Check:** *Apakah saya membuat komponen ini reusable karena memang perlu, atau karena "siapa tahu nanti butuh"?*


---

## #4️⃣ Defensive Coding: Trust No One

Asumsikan API akan mati, data akan null, dan user akan klik tombol 10x per detik.

**Rules:**

* **No Optional Chaining Abuse:** Jangan asal tambah `?.` di mana-mana. Perbaiki sumber datanya atau berikan *default value* di awal.
* **Validation at Boundaries:** Gunakan library validasi (seperti **Yup**) saat menerima data dari API/Form. Jangan percaya tipe data TypeScript dari API secara buta.
* **Empty States:** Desain UI untuk 4 kondisi: *Loading, Success, Error, Empty*.

**❌ Bad (Menghasilkan optional chaining)**

```ts
function MyComponent({ items }: { items?: string[] | null }) {
  const sanitized = items?.filter(Boolean) // type: string[] | undefined
}
```

**✅ Good (Gunakan default value)**

```ts
function MyComponent({ items = [] }: { items?: string[] | null }) {
  const sanitized = items.filter(Boolean) // type: string[]
}
```

**❌ Bad (Pake nullish coalescing “aja”)**

```ts
function ProfileStudent({ profile }: { profile?: StudentNational }) {
  const userAddress = {
    street: profile?.address.name ?? '',
    phone: profile?.address.phone ?? '',
  }
}

const abc = 'APP_CONFIG_ABC'

process.env.APP_CONFIG_ABC ?? '-1'
```

\
\
**✅ Good (Gunakan empty state)**

```ts
function ProfileStudent({ profile }: { profile: StudentNational }) {
  const userAddress = {
    street: profile.address.name,
    phone: profile.address.phone
  }
}

// Sediakan empty state yang valid
<ProfileStudent profile={createEmptyProfile()} />
```

**❌ Bad (Error akan di lempar ke komponen server)**

```ts
"use server"

export async function getUser(userId: string): Promise<User | null> {
  return await api.get(`/users/${userId}`)
}
```

**✅ Good (Error tidak merusak komponen server)**

```ts
"use server"

export async function getUser(userId: string): Promise<User | null> {
  try {
    const user = await api.get(`/users/${userId}`)
    return createResponseSuccess(user)
  } catch (error) {
    logger.error('Failed to fetch user', { userId, error })
    return createResponseError(error, null)
  }
}

async function UserCard({ params }) {
  const userId = await params
  const { data: user } = await getUser(params.id)
  
  // Menghindari optional chaining
  if (!user) {
    return notFound()
  }
  
  return <div>{user.fullName}</div>
}
```

> **Self Check:** *Apa yang terjadi pada komponen ini jika internet user putus saat loading?*


---

## #5️⃣ Performance: User Experience First

Performa bukan cuma skor Lighthouse, tapi soal *perceived speed* (kecepatan yang dirasakan user).

**Rules:**

* **Server Side First:** Pindahkan komputasi berat ke Server Component (Next.js) atau Backend. Client device (HP user) mungkin kentang.
* **Correct Dependency:** Jangan bohong di `useEffect` dependency array hanya untuk menghindari lint warning. Perbaiki logikanya.
* **No Premature Optimization:** Jangan bungkus semua fungsi dengan `useCallback` kecuali benar-benar perlu (referential equality untuk child component). Memori juga resource berharga.

**❌ Bad (Blocking Main Thread)**

```tsx
// Sorting ribuan item di Client saat render

function ProductList({ items }) {
  const sorted = items.sort(complexAlgo); // Bikin UI nge-freeze
  const sortedRef = useRef(() => items.sort(complexAlgo));
  return <div>...</div>;
}
```

**✅ Good (Offload work)**

```tsx
// Sort di server, client terima jadi

async function ProductList() {
  const items = await getBatches({ orderBy: { name: 'desc' } });
  return <ClientList items={items.sort(complexAlgo)} />;
}
```


---

## #6️⃣ TypeScript: Strictness is Safety

TypeScript adalah kontrak. Jangan melanggar kontrak dengan `any`.

**Rules:**

* **No** `any`: `any` mematikan TypeScript. Gunakan `unknown` jika tipe data benar-benar belum tahu, lalu lakukan *narrowing*.
* **No Magic Strings:** Gunakan `Union Types` atau `Enums` atau `as const`.
* **Exhaustive Checking:** Pastikan semua kemungkinan dalam `switch-case` tertangani.

**❌ Bad (Loose Types)**

```typescript
const status = "active"; // String biasa

function update(data: any) { ... } // Hilang type safety
const s: { key: string } | undefined = {
  key?: string
};
```

**✅ Good (Strict Types)**

```typescript
const STATUS = {
  ACTIVE: 'active',
  INACTIVE: 'inactive'
} as const;

type StatusType = typeof STATUS[keyof typeof STATUS]; // 'active' | 'inactive'

function update(data: UserDTO) { ... }
```

> **Self Check:** *Apakah TypeScript akan berteriak (error) jika saya typo nama properti? Jika tidak, typing saya kurang ketat.*


---

## #7️⃣ Clean Code: The Boy Scout Rule

*"Leave the code better than you found it."*

**Rules:**

* **Hapus Dead Code:** Jangan dikomentari (`// code lama`), hapus saja. Git punya history.
* **Magic Numbers:** Angka tanpa nama adalah dosa. Pindahkan ke `constants`.
* **Short Functions:** Fungsi idealnya melakukan 1 hal. Jika > 30 baris, pertimbangkan refactor.

**❌ Bad**

```javascript
// Apa itu 86400000?
doSomething(logout, 86400000);

// NOTE: PERLU ADA KRN BE MEMBUTUHKAN
setTimeout()
```

\
**✅ Good**

```javascript
const ONE_DAY_MS = 24 * 60 * 60 * 1000;
doSomething(logout, ONE_DAY_MS);
```


---

## #8️⃣ Git & Review Etiquette

Merge Request (MR) adalah surat cinta untuk reviewer. Buatlah mudah dibaca.

**Rules:**

* **Small PRs:** Maksimal 300-400 baris perubahan. PR besar adalah sumber bug.
* **Conventional Commits:** `feat:`, `fix:`, `chore:`, `refactor:`.
* **Description:** Jelaskan "WHAT" (apa yang berubah) dan "WHY" (kenapa diubah).
* **Self-Review:** Jangan minta orang review sebelum kamu review PR-mu sendiri.


---

## #9️⃣ Testing: Behavior over Implementation (for future)

**Rules:**

* **Test User Flow:** Test "User klik tombol simpan -> Muncul pesan sukses", BUKAN "Fungsi `saveData` dipanggil".
* **Integration > Unit:** Untuk UI, Integration test lebih bernilai daripada Unit test yang terlalu detail.

**❌ Bad (Testing Implementation Details)**

```javascript
expect(component.state.isOpen).toBe(true); // Rapuh jika nama state berubah
```

**✅ Good (Testing Behavior)**

```javascript
expect(screen.getByText('Modal Title')).toBeVisible(); // Kuat, user melihat ini
```


---

# 🔍 The Pre-Flight Checklist

*Sebelum klik tombol "Create Merge Request", centang ini dalam hati:*

| No | Kategori | Pertanyaan Kritis |
|----|----|----|
| 1 | **Naming** | Apakah nama variabel saya sudah jelas tanpa perlu membuka kamus/bertanya? |
| 2 | **Logic** | Apakah ada logic bisnis yang nyasar di komponen UI? |
| 3 | **State** | Apakah saya membuat state baru yang sebenarnya bisa diturunkan (*derived*) dari props? |
| 4 | **Safety** | Sudahkah saya handle kondisi: Data Kosong? Error 500? Loading lambat? |
| 5 | **Types** | Apakah ada `any` atau `ts-ignore`? (Jika ada, wajib jelaskan alasannya di PR). |
| 6 | **Cleanup** | Apakah `console.log` dan kode mati sudah dihapus? |
| 7 | **Performance** | Apakah ada loop di dalam render atau re-render yang tidak perlu? |
| 8 | **A11y** | Apakah tombol punya label? Apakah gambar punya alt text? |
| 9 | `useEffect` | See @[useEffect Usage Guidelines](mention://77b6657f-4c7b-4c3f-877d-28a0fd164ef8/document/108a5694-21a1-46f1-87be-02707389c24a) |

\
> *"Code is read much more often than it is written."* — Guido van Rossum

\

