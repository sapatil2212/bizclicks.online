import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

type Folder = 'avatars' | 'images' | 'documents' | 'exports' | 'temp';

const folderMap: Record<Folder, string | undefined> = {
  avatars: process.env.AVATAR_STORAGE_PATH,
  images: process.env.IMAGE_STORAGE_PATH,
  documents: process.env.DOCUMENT_STORAGE_PATH,
  exports: process.env.EXPORT_STORAGE_PATH,
  temp: process.env.TEMP_STORAGE_PATH,
};

function resolveDir(folder: Folder): string {
  return folderMap[folder] || path.join(process.cwd(), 'uploads', folder);
}

export async function saveUploadedFile(
  file: File,
  folder: Folder
): Promise<{ url: string; filePath: string }> {
  const dir = resolveDir(folder);
  fs.mkdirSync(dir, { recursive: true });

  const safeName = file.name.replace(/[/\\]/g, '_');
  const filename = crypto.randomUUID() + '-' + safeName;

  const buffer = Buffer.from(await file.arrayBuffer());
  fs.writeFileSync(path.join(dir, filename), buffer);

  return {
    filePath: path.join(dir, filename),
    url: '/api/uploads/' + folder + '/' + filename,
  };
}
