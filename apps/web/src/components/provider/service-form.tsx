"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Alert } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/field";

export type ServiceFormValues = {
  title: string;
  description: string;
  categoryId: string;
  price: string;
  duration: string;
  location: string;
};

type Category = {
  id: string;
  name: string;
};

export function ServiceForm({
  categories,
  categoriesLoading = false,
  submitting,
  error,
  success,
  initialValues,
  submitLabel,
  submittingLabel,
  cancelHref,
  onSubmit,
}: {
  categories: Category[];
  categoriesLoading?: boolean;
  submitting: boolean;
  error: string;
  success: string;
  initialValues: ServiceFormValues;
  submitLabel: string;
  submittingLabel: string;
  cancelHref: string;
  onSubmit: (values: ServiceFormValues) => void;
}) {
  const [form, setForm] = useState<ServiceFormValues>(initialValues);

  function updateField(
    event: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit(form);
  }

  return (
    <Card>
      <CardContent className="p-6 sm:p-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          <Field label="Service name" htmlFor="title" required>
            <Input
              id="title"
              name="title"
              value={form.title}
              onChange={updateField}
              required
              maxLength={120}
              placeholder="e.g. Home deep cleaning"
            />
          </Field>

          <Field
            label="Description"
            htmlFor="description"
            required
            hint="Explain what's included so customers know what to expect."
          >
            <Textarea
              id="description"
              name="description"
              value={form.description}
              onChange={updateField}
              required
              rows={4}
              placeholder="Describe the service, what it covers and anything the customer should prepare."
            />
          </Field>

          <Field label="Category" htmlFor="categoryId" required>
            <Select
              id="categoryId"
              name="categoryId"
              value={form.categoryId}
              onChange={updateField}
              required
              disabled={categoriesLoading || categories.length === 0}
            >
              <option value="">
                {categoriesLoading
                  ? "Loading categories…"
                  : categories.length === 0
                    ? "No categories available"
                    : "Select a category"}
              </option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Price (₹)" htmlFor="price" required>
              <Input
                id="price"
                name="price"
                type="number"
                min="1"
                value={form.price}
                onChange={updateField}
                required
                placeholder="e.g. 1499"
              />
            </Field>

            <Field
              label="Duration (minutes)"
              htmlFor="duration"
              required
              hint="Approximate time the service takes."
            >
              <Input
                id="duration"
                name="duration"
                type="number"
                min="1"
                step="1"
                value={form.duration}
                onChange={updateField}
                required
                placeholder="e.g. 120"
              />
            </Field>
          </div>

          <Field
            label="Service location"
            htmlFor="location"
            hint="Where the service is offered or performed."
          >
            <Input
              id="location"
              name="location"
              value={form.location}
              onChange={updateField}
              maxLength={120}
              placeholder="e.g. Lucknow"
            />
          </Field>

          {error && <Alert variant="error">{error}</Alert>}
          {success && <Alert variant="success">{success}</Alert>}

          <div className="flex flex-col-reverse gap-3 border-t border-border pt-6 sm:flex-row sm:justify-end">
            <Link
              href={cancelHref}
              className={buttonVariants({ variant: "secondary" })}
            >
              Cancel
            </Link>
            <Button
              type="submit"
              loading={submitting}
              disabled={categories.length === 0}
            >
              {submitting ? submittingLabel : submitLabel}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
