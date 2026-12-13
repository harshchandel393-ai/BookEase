"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  DashboardShell,
  providerNav,
} from "@/components/layout/dashboard-shell";
import {
  ServiceForm,
  type ServiceFormValues,
} from "@/components/provider/service-form";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { PageHeader } from "@/components/ui/page-header";
import { API_URL, clearAuth } from "@/lib/api";

type Category = {
  id: string;
  name: string;
  description?: string | null;
};

const emptyValues: ServiceFormValues = {
  title: "",
  description: "",
  categoryId: "",
  price: "",
  duration: "",
  location: "",
};

export default function NewServicePage() {
  const router = useRouter();

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    async function loadCategories() {
      try {
        const token = localStorage.getItem("bookease_token");

        if (!token) {
          router.replace("/login");
          return;
        }

        const response = await fetch(
          `${API_URL}/api/provider/services/categories`,
          {
            headers: { Authorization: `Bearer ${token}` },
          },
        );

        const data = await response.json();

        if (response.status === 401) {
          clearAuth();
          router.replace("/login");
          return;
        }

        if (!response.ok) {
          throw new Error(data.message || "Could not load categories.");
        }

        setCategories(data.categories || []);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Something went wrong.",
        );
      } finally {
        setLoading(false);
      }
    }

    loadCategories();
  }, [router]);

  async function handleSubmit(values: ServiceFormValues) {
    setError("");
    setSuccess("");

    const token = localStorage.getItem("bookease_token");

    if (!token) {
      router.replace("/login");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch(`${API_URL}/api/provider/services`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...values,
          price: Number(values.price),
          duration: Number(values.duration),
        }),
      });

      const data = await response.json();

      if (response.status === 401) {
        clearAuth();
        router.replace("/login");
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Service creation failed.");
      }

      setSuccess("Service created. Redirecting to your dashboard…");

      setTimeout(() => {
        router.push("/provider/dashboard");
      }, 1200);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <DashboardShell role="PROVIDER" navItems={providerNav}>
      <Breadcrumbs
        items={[
          { label: "Dashboard", href: "/provider/dashboard" },
          { label: "My services", href: "/provider/services" },
          { label: "New service" },
        ]}
      />

      <PageHeader
        className="mt-5"
        eyebrow="Provider workspace"
        title="Create a new service"
        description="Add the details customers need to understand and book your service."
      />

      <div className="mt-6 max-w-3xl">
        <ServiceForm
          categories={categories}
          categoriesLoading={loading}
          submitting={submitting}
          error={error}
          success={success}
          initialValues={emptyValues}
          submitLabel="Create service"
          submittingLabel="Creating service…"
          cancelHref="/provider/services"
          onSubmit={handleSubmit}
        />
      </div>
    </DashboardShell>
  );
}
