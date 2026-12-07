import { Link } from 'react-router-dom';

const contactEmail = import.meta.env.VITE_STORE_CONTACT_EMAIL?.trim();

export default function StorefrontFooter() {
  return (
    <footer className="mt-10 border-t border-gray-200 bg-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <section>
          <Link to="/" className="inline-flex items-center gap-2 text-lg font-extrabold text-gray-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gray-900 text-xs font-black text-white">
              S
            </span>
            Storefront
          </Link>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-gray-600">
            Discover products, check availability, and save items for restock updates.
          </p>
        </section>

        <section id="about">
          <h2 className="text-sm font-bold text-gray-900">About</h2>
          <p className="mt-3 text-sm leading-relaxed text-gray-600">
            Storefront makes it easy to browse the catalog, manage your cart, and keep
            track of products you are waiting for.
          </p>
        </section>

        <nav aria-label="Footer navigation">
          <h2 className="text-sm font-bold text-gray-900">Explore</h2>
          <div className="mt-3 flex flex-col items-start gap-2 text-sm text-gray-600">
            <Link to="/" className="hover:text-gray-900">Shop products</Link>
            <Link to="/about" className="hover:text-gray-900">About the store</Link>
            <a href="#contact" className="hover:text-gray-900">Contact</a>
          </div>
        </nav>

        <section id="contact">
          <h2 className="text-sm font-bold text-gray-900">Contact</h2>
          {contactEmail ? (
            <a
              href={`mailto:${contactEmail}`}
              className="mt-3 inline-block text-sm text-gray-600 underline decoration-gray-300 underline-offset-4 hover:text-gray-900"
            >
              {contactEmail}
            </a>
          ) : (
            <p className="mt-3 text-sm leading-relaxed text-gray-600">
              Store contact details have not been configured yet.
            </p>
          )}
        </section>
      </div>

      <div className="border-t border-gray-100">
        <p className="mx-auto max-w-6xl px-4 py-4 text-xs text-gray-500">
          © {new Date().getFullYear()} Storefront. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
