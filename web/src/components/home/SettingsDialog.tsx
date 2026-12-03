"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { usePathname, useRouter } from "next/navigation";
import { usePersistentUserChoices } from "@livekit/components-react";
import { AnimatedIcon } from "@/components/ui/animated-icon";
import {
  Settings as settingLight,
  Video as videoLight,
  Mic as voiceLight,
  Volume2 as volumeUpLight,
  Film,
  Pencil,
  Trash2,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RecordingSettings } from "@/components/home/settings/RecordingSettings";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { isMediaSupported, useAudioLevel, useDeviceList, useMediaStream } from "@/hooks/useMediaPreview";
import { canChooseAudioOutput, getSavedAudioOutput, playTestSound, saveAudioOutput } from "@/lib/audioOutput";
import { UserAvatar } from "@/components/ui/user-avatar";
import { useCurrentUser } from "@/hooks/useVmeet";
import { MIN_PASSWORD_LENGTH, SUPER_ADMIN_ID, isSuperAdminId, type PublicAccount } from "@/lib/dummyUsers";
import { createAdmin, deleteAdmin, fetchAdmins, updateAdmin } from "@/services/accountsApi";
import { cn } from "@/lib/utils";

type SettingsTab = "audio" | "video" | "recordings" | "admin";

const TABS: { id: SettingsTab; label: string; icon: LucideIcon; isAdminOnly?: boolean }[] = [
  { id: "audio", label: "Audio", icon: voiceLight },
  { id: "video", label: "Video", icon: videoLight },
  { id: "recordings", label: "Rekaman", icon: Film, isAdminOnly: true },
  { id: "admin", label: "Admin", icon: settingLight },
];

/// Dialog Setelan bergaya Google Meet: navigasi kiri, isi kanan. Pilihan mikrofon & kamera disimpan
/// LiveKit di localStorage (dipakai layar pra-gabung); pengeras suara disimpan sendiri (lib/audioOutput).
export function SettingsDialog() {
  const [activeTab, setActiveTab] = useState<SettingsTab>("audio");
  const [isOpen, setIsOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const { data: currentUser } = useCurrentUser();
  const isAdmin = currentUser?.role === "admin";

  const handleSelectTab = (tab: SettingsTab) => {
    // Menu Admin: pengguna non-admin diarahkan untuk masuk sebagai admin dulu, lalu kembali ke halaman ini.
    if (tab === "admin" && !isAdmin) {
      setIsOpen(false);
      router.push(`/login?admin=1&returnTo=${encodeURIComponent(pathname)}`);
      return;
    }
    setActiveTab(tab);
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger render={<Button variant="ghost" size="icon-lg" aria-label="Setelan" className="rounded-full" />}>
        <AnimatedIcon icon={settingLight} size={22} isHovered={isOpen} />
      </DialogTrigger>
      <DialogContent className="w-[min(50rem,calc(100vw-2rem))] max-w-none gap-0 overflow-hidden rounded-3xl p-0 sm:max-w-none">
        <div className="grid h-[min(34rem,calc(100dvh-4rem))] grid-cols-1 grid-rows-[auto_minmax(0,1fr)] md:grid-cols-[14rem_1fr] md:grid-rows-1">
          <nav aria-label="Kategori setelan" className="flex flex-wrap items-center gap-1 border-b px-4 pt-4 pb-3 md:flex-col md:items-stretch md:flex-nowrap md:border-r md:border-b-0 md:px-0 md:py-6 md:pr-3">
            <DialogTitle className="w-full px-1 pr-10 pb-1 text-xl font-normal md:mb-4 md:px-6 md:pb-0">Setelan</DialogTitle>
            <DialogDescription className="sr-only">Pilih mikrofon, pengeras suara, dan kamera untuk rapat.</DialogDescription>
            {TABS.filter((tab) => !tab.isAdminOnly || isAdmin).map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-current={activeTab === tab.id ? "page" : undefined}
                onClick={() => handleSelectTab(tab.id)}
                className={cn(
                  "flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-left text-sm transition-colors hover:bg-muted md:gap-4 md:rounded-l-none md:rounded-r-full md:py-3 md:pr-4 md:pl-6",
                  activeTab === tab.id && "bg-primary/10 font-medium text-primary hover:bg-primary/10",
                )}
              >
                <AnimatedIcon icon={tab.icon} size={20} trigger="none" />
                {tab.label}
              </button>
            ))}
          </nav>

          {/* key: membuka ulang perangkat saat ganti tab, sehingga kamera mati ketika tab Audio dibuka */}
          <div key={activeTab} className="vmeet-text-swap min-w-0 overflow-y-auto px-5 pt-5 pb-6 md:px-8 md:pt-16 md:pb-8">
            {activeTab === "audio" ? <AudioSettings /> : activeTab === "video" ? <VideoSettings /> : activeTab === "recordings" ? <RecordingSettings /> : <AdminSettings currentUserId={currentUser?.id} />}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/// Tab Admin: daftar pengguna berperan admin dan form menambah admin baru. Hanya dapat dibuka admin.
function AdminSettings({ currentUserId }: { currentUserId?: string }) {
  const queryClient = useQueryClient();
  const { data: admins = [], isPending } = useQuery({ queryKey: ["admins"], queryFn: fetchAdmins });
  const [isSaving, setIsSaving] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [addedName, setAddedName] = useState<string | null>(null);

  const handleAdd = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    const error = await createAdmin({ name, email, password });
    setIsSaving(false);
    if (error) {
      setErrorMessage(error);
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["admins"] });
    setAddedName(name.trim());
    setErrorMessage(null);
    setName("");
    setEmail("");
    setPassword("");
    setIsAdding(false);
  };

  return (
    <section className="flex flex-col gap-4">
      <div>
        <h3 className="text-sm font-medium text-primary">Pengguna dengan peran admin</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Admin dapat memulai dan mengakhiri polling, berbagi catatan, pilih peserta acak, dan papan tulis di ruang rapat.
          {isSuperAdminId(currentUserId) ? " Sebagai super admin, kamu bisa mengedit dan menghapus admin lain." : " Hanya super admin yang bisa mengedit dan menghapus admin."}
        </p>
      </div>

      <ul className="flex flex-col divide-y rounded-2xl border">
        {admins.map((admin) => (
          <AdminRow
            key={admin.id}
            admin={admin}
            isSelf={admin.id === currentUserId}
            canManage={isSuperAdminId(currentUserId) && admin.id !== SUPER_ADMIN_ID}
            actorId={currentUserId ?? ""}
            onChanged={() => queryClient.invalidateQueries({ queryKey: ["admins"] })}
          />
        ))}
      </ul>
      <p className="text-xs text-muted-foreground">{isPending ? "Memuat daftar admin..." : `Total ${admins.length} admin.`}</p>

      {addedName && !isAdding && (
        <p role="status" className="rounded-xl bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
          {addedName} ditambahkan sebagai admin.
        </p>
      )}

      {isAdding ? (
        <form onSubmit={handleAdd} className="flex flex-col gap-3 rounded-2xl border border-sky-100 bg-sky-50/40 p-4">
          <h4 className="text-sm font-medium">Tambah admin baru</h4>
          <Input aria-label="Nama lengkap" placeholder="Nama lengkap" value={name} onChange={(event) => setName(event.target.value)} className="h-10 bg-white" required />
          <Input
            type="email"
            aria-label="Email kantor"
            placeholder="Email kantor"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="h-10 bg-white"
            required
          />
          <Input
            type="password"
            aria-label="Kata sandi"
            placeholder={`Kata sandi (min. ${MIN_PASSWORD_LENGTH} karakter)`}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="h-10 bg-white"
            required
          />
          {errorMessage && (
            <p role="alert" className="text-xs text-destructive">
              {errorMessage}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              className="rounded-full"
              onClick={() => {
                setIsAdding(false);
                setErrorMessage(null);
              }}
            >
              Batal
            </Button>
            <Button type="submit" disabled={isSaving} className="rounded-full px-5">
              {isSaving ? "Menyimpan..." : "Simpan"}
            </Button>
          </div>
        </form>
      ) : (
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setIsAdding(true);
            setAddedName(null);
          }}
          className="h-10 w-fit gap-2 rounded-full px-5"
        >
          <UserPlus aria-hidden className="size-4" />
          Tambah admin
        </Button>
      )}
      
    </section>
  );
}

type AdminRowProps = {
  admin: PublicAccount;
  isSelf: boolean;
  canManage: boolean;
  actorId: string;
  onChanged: () => Promise<unknown>;
};

/// Satu baris admin. Super admin dapat mengedit dan menghapus admin lain (bukan dirinya sendiri).
function AdminRow({ admin, isSelf, canManage, actorId, onChanged }: AdminRowProps) {
  const [mode, setMode] = useState<"view" | "edit" | "delete">("view");
  const [name, setName] = useState(admin.name);
  const [email, setEmail] = useState(admin.email);
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const finish = async (error: string | null) => {
    setIsBusy(false);
    if (error) {
      setErrorMessage(error);
      return;
    }
    setErrorMessage(null);
    setPassword("");
    setMode("view");
    await onChanged();
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsBusy(true);
    await finish(await updateAdmin(actorId, admin.id, { name, email, password }));
  };

  const handleDelete = async () => {
    setIsBusy(true);
    await finish(await deleteAdmin(actorId, admin.id));
  };

  if (mode === "edit") {
    return (
      <li className="px-4 py-3">
        <form onSubmit={handleSave} className="flex flex-col gap-2.5">
          <Input aria-label="Nama lengkap" value={name} onChange={(event) => setName(event.target.value)} className="h-9" required />
          <Input type="email" aria-label="Email kantor" value={email} onChange={(event) => setEmail(event.target.value)} className="h-9" required />
          <Input
            type="password"
            aria-label="Kata sandi baru"
            placeholder="Kata sandi baru (kosongkan jika tidak diubah)"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="h-9"
          />
          {errorMessage && (
            <p role="alert" className="text-xs text-destructive">
              {errorMessage}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="rounded-full"
              onClick={() => {
                setMode("view");
                setName(admin.name);
                setEmail(admin.email);
                setPassword("");
                setErrorMessage(null);
              }}
            >
              Batal
            </Button>
            <Button type="submit" size="sm" disabled={isBusy} className="rounded-full px-4">
              {isBusy ? "Menyimpan..." : "Simpan"}
            </Button>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li className="flex flex-col gap-2 px-4 py-3">
      <div className="flex items-center gap-3">
        <UserAvatar name={admin.name} picture={null} className="size-10 shrink-0" fallbackClassName="text-sm" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">
            {admin.name}
            {isSelf && <span className="ml-1.5 text-xs font-normal text-muted-foreground">(Kamu)</span>}
          </p>
          <p className="truncate text-xs text-muted-foreground">{admin.email}</p>
          <Badge variant="secondary" className="mt-1 rounded-full bg-sky-100 text-[0.65rem] text-primary md:hidden">
            {admin.id === SUPER_ADMIN_ID ? "Super admin" : "Admin"}
          </Badge>
        </div>
        <Badge variant="secondary" className="hidden shrink-0 rounded-full bg-sky-100 text-[0.65rem] text-primary md:inline-flex">
          {admin.id === SUPER_ADMIN_ID ? "Super admin" : "Admin"}
        </Badge>
        {canManage && mode === "view" && (
          <div className="flex shrink-0 items-center gap-0.5">
            <Button type="button" variant="ghost" size="icon-sm" aria-label={`Edit ${admin.name}`} onClick={() => setMode("edit")} className="rounded-full">
              <Pencil className="size-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={`Hapus ${admin.name}`}
              onClick={() => setMode("delete")}
              className="rounded-full text-destructive hover:bg-red-50 hover:text-destructive"
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        )}
      </div>
      {mode === "delete" && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
          <span>Hapus {admin.name} dari daftar admin?</span>
          <div className="flex shrink-0 gap-1.5">
            <Button type="button" variant="ghost" size="sm" className="rounded-full" disabled={isBusy} onClick={() => setMode("view")}>
              Batal
            </Button>
            <Button type="button" size="sm" disabled={isBusy} onClick={handleDelete} className="rounded-full bg-red-600 px-4 text-white hover:bg-red-700">
              {isBusy ? "Menghapus..." : "Hapus"}
            </Button>
          </div>
        </div>
      )}
      {errorMessage && (
        <p role="alert" className="text-xs text-destructive">
          {errorMessage}
        </p>
      )}
    </li>
  );
}

function AudioSettings() {
  const { userChoices, saveAudioInputDeviceId } = usePersistentUserChoices({ preventSave: false });
  const { stream, isBlocked } = useMediaStream("audioinput", userChoices.audioDeviceId || undefined);
  const microphones = useDeviceList("audioinput", stream);
  const speakers = useDeviceList("audiooutput", stream);
  const level = useAudioLevel(stream);
  const [speakerId, setSpeakerId] = useState(() => getSavedAudioOutput() ?? "");

  const handleSpeakerChange = (deviceId: string) => {
    setSpeakerId(deviceId);
    saveAudioOutput(deviceId);
  };

  return (
    <div className="flex flex-col gap-8">
      <SettingRow label="Mikrofon" trailing={<MicLevel level={level} />}>
        <DeviceSelect
          label="Mikrofon"
          icon={voiceLight}
          devices={microphones}
          value={userChoices.audioDeviceId}
          onChange={saveAudioInputDeviceId}
          isBlocked={isBlocked}
        />
      </SettingRow>

      {canChooseAudioOutput() && (
        <SettingRow
          label="Pengeras Suara"
          trailing={
            <Button variant="ghost" className="rounded-full px-5 text-primary" onClick={() => void playTestSound(speakerId || undefined)}>
              Tes
            </Button>
          }
        >
          <DeviceSelect
            label="Pengeras suara"
            icon={volumeUpLight}
            devices={speakers}
            value={speakerId}
            onChange={handleSpeakerChange}
            isBlocked={isBlocked}
          />
        </SettingRow>
      )}
    </div>
  );
}

function VideoSettings() {
  const { userChoices, saveVideoInputDeviceId } = usePersistentUserChoices({ preventSave: false });
  const { stream, isBlocked } = useMediaStream("videoinput", userChoices.videoDeviceId || undefined);
  const cameras = useDeviceList("videoinput", stream);

  return (
    <SettingRow label="Kamera" trailing={<CameraPreview stream={stream} />}>
      <DeviceSelect
        label="Kamera"
        icon={videoLight}
        devices={cameras}
        value={userChoices.videoDeviceId}
        onChange={saveVideoInputDeviceId}
        isBlocked={isBlocked}
      />
    </SettingRow>
  );
}

function SettingRow({ label, trailing, children }: { label: string; trailing: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-sm font-medium text-primary">{label}</h3>
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-6">
        <div className="min-w-0 flex-1">{children}</div>
        <div className="flex shrink-0 justify-start md:w-36 md:justify-center">{trailing}</div>
      </div>
    </section>
  );
}

interface DeviceSelectProps {
  label: string;
  icon: LucideIcon;
  devices: MediaDeviceInfo[];
  value: string;
  onChange: (deviceId: string) => void;
  isBlocked: boolean;
}

function DeviceSelect({ label, icon, devices, value, onChange, isBlocked }: DeviceSelectProps) {
  if (isBlocked || devices.length === 0) {
    return (
      <p role="status" className="rounded-xl border border-dashed px-4 py-3 text-sm text-muted-foreground">
        {!isMediaSupported()
          ? "Kamera dan mikrofon hanya bisa dipakai lewat HTTPS atau localhost. Buka Vmeet lewat alamat tersebut."
          : isBlocked
            ? `Akses ${label.toLowerCase()} diblokir. Izinkan di pengaturan browser, lalu buka lagi Setelan.`
            : `Mencari ${label.toLowerCase()}...`}
      </p>
    );
  }

  const selectedId = devices.some((device) => device.deviceId === value) ? value : devices[0].deviceId;
  return (
    <Select value={selectedId} onValueChange={(deviceId) => deviceId && onChange(deviceId)}>
      <SelectTrigger aria-label={label} className="h-12 w-full gap-3 rounded-xl px-4">
        <AnimatedIcon icon={icon} size={20} trigger="none" />
        <SelectValue className="flex-1 truncate text-left" />
      </SelectTrigger>
      <SelectContent>
        {devices.map((device, index) => (
          <SelectItem key={device.deviceId} value={device.deviceId}>
            {device.label || `${label} ${index + 1}`}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/// Indikator suara ala Meet: lingkaran biru dengan tiga batang yang naik-turun mengikuti suara.
function MicLevel({ level }: { level: number }) {
  const barHeights = [0.55, 1, 0.55].map((scale) => 4 + Math.round(level * 14 * scale));
  return (
    <span
      role="meter"
      aria-label="Level mikrofon"
      aria-valuenow={Math.round(level * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
      className="flex size-10 items-center justify-center gap-0.75 rounded-full bg-primary"
    >
      {barHeights.map((height, index) => (
        <span key={index} className="w-1 rounded-full bg-white transition-[height] duration-75" style={{ height }} />
      ))}
    </span>
  );
}

function CameraPreview({ stream }: { stream: MediaStream | null }) {
  const videoRef = useRef<HTMLVideoElement>(null);

  // Menempelkan stream kamera ke elemen <video> (sinkronisasi dengan DOM).
  useEffect(() => {
    if (videoRef.current) videoRef.current.srcObject = stream;
  }, [stream]);

  return (
    <div className="aspect-video w-36 overflow-hidden rounded-xl bg-muted">
      {stream && <video ref={videoRef} autoPlay muted playsInline className="size-full -scale-x-100 object-cover" />}
    </div>
  );
}
