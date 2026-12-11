'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { ChevronLeft, Loader2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { DoctorEditForm } from '@/components/healthcare/doctor-form-modal';
import { summarize } from '@/lib/healthcare/schedule';
import { api, type Department, type DirectoryDoctor } from '@/components/healthcare/api';

/** Where the admin came from: the Staff & Doctors page, or Business Setup. */
const backTo = () => (new URLSearchParams(window.location.search).get('from') === 'staff' ? '/healthcare/staff' : '/healthcare/setup?tab=doctors');

export default function EditDoctorPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params.id;

  const [doctor, setDoctor] = useState<DirectoryDoctor | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    Promise.all([
      api<DirectoryDoctor>(`/api/healthcare/doctors/${id}`),
      api<Department[]>('/api/healthcare/departments'),
    ])
      .then(([doc, depts]) => {
        setDoctor(doc);
        setDepartments(depts);
      })
      .catch((e: unknown) => {
        toast.error((e as Error).message);
        router.push(backTo());
      })
      .finally(() => setLoading(false));
  }, [id, router]);

  const handleSaved = useCallback(
    (_doctor: DirectoryDoctor) => {
      router.push(backTo());
    },
    [router],
  );

  const handleCancel = useCallback(() => {
    router.push(backTo());
  }, [router]);

  const sum = doctor ? summarize(doctor.schedule) : null;

  return (
    <div className="space-y-4 p-4 md:p-6">
      <div className="flex items-center gap-2">
        <Button size="sm" variant="ghost" className="gap-1" onClick={handleCancel}>
          <ChevronLeft className="size-3.5" /> Back
        </Button>
        <div className="min-w-0">
          <h1 className="truncate text-base font-semibold">
            Edit {doctor?.name ?? 'Doctor'}
          </h1>
          {sum && (
            <p className="text-[11px] text-muted-foreground">
              {sum.workingDays} working day{sum.workingDays === 1 ? '' : 's'} · {sum.slotsPerWeek} slots per week
            </p>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : doctor ? (
        <DoctorEditForm
          doctor={doctor}
          departments={departments}
          onSaved={handleSaved}
          onCancel={handleCancel}
        />
      ) : null}
    </div>
  );
}
