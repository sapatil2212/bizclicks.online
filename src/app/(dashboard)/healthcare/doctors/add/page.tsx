'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { ChevronLeft, Loader2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { DoctorAddForm } from '@/components/healthcare/doctor-add-form';
import { api, type Department, type DirectoryDoctor } from '@/components/healthcare/api';

/** Where the admin came from: the Staff & Doctors page, or Business Setup. */
const backTo = () => (new URLSearchParams(window.location.search).get('from') === 'staff' ? '/healthcare/staff' : '/healthcare/setup?tab=doctors');

export default function AddDoctorPage() {
  const router = useRouter();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<Department[]>('/api/healthcare/departments')
      .then(setDepartments)
      .catch((e: unknown) => toast.error((e as Error).message))
      .finally(() => setLoading(false));
  }, []);

  const handleSaved = useCallback(
    (_doctor: DirectoryDoctor) => {
      router.push(backTo());
    },
    [router],
  );

  const handleCancel = useCallback(() => {
    router.push(backTo());
  }, [router]);

  return (
    <div className="space-y-4 p-4 md:p-6">
      <div className="flex items-center gap-2">
        <Button size="sm" variant="ghost" className="gap-1" onClick={handleCancel}>
          <ChevronLeft className="size-3.5" /> Back
        </Button>
        <h1 className="text-base font-semibold">Add Doctor</h1>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <DoctorAddForm
          departments={departments}
          onSaved={handleSaved}
          onCancel={handleCancel}
        />
      )}
    </div>
  );
}
