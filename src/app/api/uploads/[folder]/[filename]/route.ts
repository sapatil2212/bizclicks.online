import { NextRequest } from 'next/server';
import fs from 'fs';
import path from 'path';

type Folder = 'avatars' | 'images' | 'documents' | 'exports' | 'temp';

const ALLOWED_FOLDERS: Folder[] = ['avatars', 'images', 'documents', 'exports', 'temp'];

const folderEnvMap: Record<Folder, string | undefined> = {
  avatars: process.env.AVATAR_STORAGE_PATH,
  images: process.env.IMAGE_STORAGE_PATH,
  documents: process.env.DOCUMENT_STORAGE_PATH,
  exports: process.env.EXPORT_STORAGE_PATH,
  temp: process.env.TEMP_STORAGE_PATH,
};

function resolveDir(folder: Folder): string {
  return folderEnvMap[folder] || path.join(process.cwd(), 'uploads', folder);
}

function getMimeType(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  switch (ext) {
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg';
    case '.png':
      return 'image/png';
    case '.gif':
      return 'image/gif';
    case '.webp':
      return 'image/webp';
    case '.pdf':
      return 'application/pdf';
    case '.mp4':
      return 'video/mp4';
    default:
      return 'application/octet-stream';
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ folder: string; filename: string }> }
) {
  const { folder, filename } = await params;

  if (!ALLOWED_FOLDERS.includes(folder as Folder)) {
    return new Response('Not found', { status: 400 });
  }

  if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
    return new Response('Invalid filename', { status: 400 });
  }

  const dir = resolveDir(folder as Folder);
  const filePath = path.join(dir, filename);

  if (!fs.existsSync(filePath)) {
    return new Response('Not found', { status: 404 });
  }

  const data = fs.readFileSync(filePath);
  const mimeType = getMimeType(filename);

  return new Response(data, {
    status: 200,
    headers: {
      'Content-Type': mimeType,
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
}
