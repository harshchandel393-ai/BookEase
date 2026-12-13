"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  DashboardShell,
  providerNav,
} from "@/components/layout/dashboard-shell";
import {
  ServiceForm,
  type ServiceFormValues,
} from "@/components/provider/service-form";
import { Alert } from "@/components/ui/alert";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { PageHeader } from "@/components/ui/page-header";
import { CardSkeleton } from "@/components/ui/skeleton";
import { API_URL, clearAuth } from "@/lib/api";

type Category = {
  id: string;
  name: string;
};

type Service = {
  id: string;
  title: string;
  description: string;
  price: number;
  duration: number;
  location: string | null;
  categoryId: string;
};

export default function EditServicePage() {
  const router = useRouter();
  const params = useParams();
  const serviceId = params.id as string;

  const [categories, setCategories] = useState<Category[]>([]);
  const [values, setValues] = useState<ServiceFormValues | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    async function loadData() {
      try {
        const token = localStorage.getItem("bookease_token");

        if (!token) {
          router.replace("/login");
          return;
        }

        const headers = {
          Authorization: `Bearer ${token}`,
        };

        const [serviceResponse, categoryResponse] = await Promise.all([
          fetch(`${API_URL}/api/provider/services`, { headers }),
          fetch(`${API_URL}/api/provider/services/categories`, { headers }),
        ]);

        const serviceData = await serviceResponse.json();
        const categoryData = await categoryResponse.json();

        if (serviceResponse.status === 401 || categoryResponse.status === 401) {
          clearAuth();
          router.replace("/login");
          return;
        }

        if (!serviceResponse.ok) {
          throw new Error(serviceData.message || "Unable to load services.");
        }

        if (!categoryResponse.ok) {
          throw new Error(
            categoryData.message || "Unable to load categories.",
          );
        }

        const service: Service | undefined = (
          serviceData.services || []
        ).find((item: Service) => item.id === serviceId);

        if (!service) {
          throw new Error("Service not found or you do not have access.");
        }

        setCategories(categoryData.categories || []);
        setValues({
          title: service.title,
          description: service.description,
          categoryId: service.categoryId,
          price: String(service.price),
          duration: String(service.duration),
          location: service.location || "",
        });
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Something went wrong.",
        );
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [serviceId, router]);

  async function handleSubmit(formValues: ServiceFormValues) {
    setError("");
    setSuccess("");

    const token = localStorage.getItem("bookease_token");

    if (!token) {
      router.replace("/login");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch(
        `${API_URL}/api/provider/services/${serviceId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            ...formValues,
            price: Number(formValues.price),
            duration: Number(formValues.duration),
          }),
        },
      );

      const data = await response.json();

      if (response.status === 401) {
        clearAuth();
        router.replace("/login");
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Service update failed.");
      }

      setSuccess("Changes saved. Redirecting to your services…");

      setTimeout(() => {
        router.push("/provider/services");
      }, 1000);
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
          { label: "Edit service" },
        ]}
      />

      <PageHeader
        className="mt-5"
        eyebrow="Provider workspace"
        title="Edit service"
        description="Update the details customers see on your listing."
      />

      <div className="mt-6 max-w-3xl">
        {loading ? (
          <CardSkeleton />
        ) : !values ? (
          <Alert variant="error" title="Unable to load this service">
            {error || "The service could not be found."}
          </Alert>
        ) : (
          <ServiceForm
            key={serviceId}
            categories={categories}
            submitting={submitting}
            error={error}
            success={success}
            initialValues={values}
            submitLabel="Save changes"
            submittingLabel="Saving changes…"
            cancelHref="/provider/services"
            onSubmit={handleSubmit}
          />
        )}
      </div>
    </DashboardShell>
  );
}
