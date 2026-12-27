import { Link } from "react-router-dom";
import { CONTACT_INFO } from "../constants";

function Footer() {
  return (
    <footer className="bg-green-900 px-4 py-8 text-center text-white sm:px-8">
      <div className="mx-auto max-w-4xl">
        <h2 className="text-xl font-bold">🐾 StrayPaws</h2>
        <p className="mt-2 text-green-100">Every animal deserves a safe and loving home.</p>

        <div
          className="mt-4 flex flex-col items-center gap-1 text-sm text-green-100"
          aria-label="Contact information"
        >
          <p>
            <span aria-hidden="true">📧</span>{" "}
            <a href={`mailto:${CONTACT_INFO.email}`} className="hover:text-white hover:underline">
              {CONTACT_INFO.email}
            </a>
          </p>
          <p>
            <span aria-hidden="true">📞</span>{" "}
            <a
              href={`tel:${CONTACT_INFO.phone.replace(/\s+/g, "")}`}
              className="hover:text-white hover:underline"
            >
              {CONTACT_INFO.phone}
            </a>
          </p>
          <p>
            <span aria-hidden="true">📍</span> {CONTACT_INFO.address}
          </p>
        </div>

        <nav aria-label="Footer" className="mt-4 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-green-100">
          <Link to="/adoption" className="hover:text-white hover:underline">
            Adopt &amp; Foster
          </Link>
          <Link to="/reports" className="hover:text-white hover:underline">
            Active Reports
          </Link>
          <Link to="/report" className="hover:text-white hover:underline">
            Report an Animal
          </Link>
          <Link to="/login" className="hover:text-white hover:underline">
            Login
          </Link>
        </nav>
        <p className="mt-5 text-sm text-green-200">© 2026 StrayPaws. All rights reserved.</p>
      </div>
    </footer>
  );
}

export default Footer;
