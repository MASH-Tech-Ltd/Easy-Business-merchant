'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { api } from '@/utils/api';
import LandingPageForm from '@/components/landing-pages/LandingPageForm';

export default function EditLandingPage() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!params?.id) return;
    api
      .get(`/landing-pages/${params.id}`)
      .then((res) => setData(res.data?.data || null))
      .finally(() => setLoading(false));
  }, [params?.id]);

  if (loading) {
    return (
      <div className="p-12 text-center text-sm text-gray-500">
        Loading landing page...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-12 text-center text-sm text-red-500">
        Landing page not found.
      </div>
    );
  }

  return <LandingPageForm initialData={data} isEdit={true} />;
}
