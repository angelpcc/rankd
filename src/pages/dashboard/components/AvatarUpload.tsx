import { useState, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
import { initialsOf } from '@/lib/initials';


interface Props {
  userId: string;
  currentAvatarUrl: string | null;
  displayName: string;
  onUploadSuccess: (url: string) => void;
  onError: (msg: string) => void;
}

export default function AvatarUpload({ userId, currentAvatarUrl, displayName, onUploadSuccess, onError }: Props) {
  const { t } = useTranslation();
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(currentAvatarUrl);
  const inputRef = useRef<HTMLInputElement>(null);

  const initials = initialsOf(displayName, 'F');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate type
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.type)) {
      onError(t('ap_av_type'));
      return;
    }

    // Validate size (5MB)
    if (file.size > 5 * 1024 * 1024) {
      onError(t('ap_av_size'));
      return;
    }

    // Local preview
    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);
    setUploading(true);

    try {
      const ext = file.name.split('.').pop();
      const filePath = `${userId}/avatar.${ext}`;

      // Upload to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, { upsert: true, contentType: file.type });

      if (uploadError) throw uploadError;

      // Get public URL
      const { data } = supabase.storage.from('avatars').getPublicUrl(filePath);
      const publicUrl = `${data.publicUrl}?t=${Date.now()}`;

      // Update profiles table
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: publicUrl, updated_at: new Date().toISOString() })
        .eq('id', userId);

      if (updateError) throw updateError;

      setPreview(publicUrl);
      onUploadSuccess(publicUrl);
    } catch (err) {
      console.error('Avatar upload error:', err);
      setPreview(currentAvatarUrl);
      onError(t('ap_av_error'));
    } finally {
      setUploading(false);
      // Reset input so same file can be re-selected
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="flex flex-col items-center gap-3 mb-2">
      <button type="button" className="ap-avatar" aria-label={t(preview ? 'ap_av_change' : 'ap_av_add')} disabled={uploading} onClick={() => inputRef.current?.click()}>
        {preview ? <img src={preview} alt={displayName} /> : initials}
      </button>
      <button type="button" className="rk-nav-btn" disabled={uploading} onClick={() => inputRef.current?.click()}>
        {t(uploading ? 'ap_av_sending' : preview ? 'ap_av_change' : 'ap_av_add')}
      </button>
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={handleFileChange} className="hidden" />
    </div>
  );
}
