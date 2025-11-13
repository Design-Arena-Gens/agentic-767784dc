"use client";

import Chat from "@/components/Chat";

export default function HomePage() {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="order-2 lg:order-1">
        <div className="bg-white rounded-xl border shadow-sm p-6">
          <h1 className="text-2xl font-semibold mb-2">Welcome</h1>
          <p className="text-sm text-gray-600 mb-4">
            We?re a family-run, trusted auto body repair and spray-painting centre.
            We specialise in collision repair, dent removal, chassis straightening, rust
            treatment, polishing, and full vehicle resprays. We also assist with
            insurance claims.
          </p>
          <ul className="list-disc pl-5 text-sm grid gap-1 text-gray-700">
            <li>Professional, honest advice</li>
            <li>OEM-grade materials and colour matching</li>
            <li>Lifetime workmanship guarantee</li>
            <li>Insurance claim assistance</li>
          </ul>
        </div>
      </section>
      <section className="order-1 lg:order-2">
        <Chat />
      </section>
    </div>
  );
}
