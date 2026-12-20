import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Hero() {
  const { user } = useAuth();

  return (
    <section className="hero">
      <h1>Campus Lost &amp; Found</h1>
      <p>
        Lost something on campus? Found an item that isn't yours?
        Our platform connects you with your belongings — fast, secure, and easy.
      </p>
      <div className="hero-actions">
        <Link to="/report-lost" className="btn btn-lg btn-hero-primary">
          Report Lost Item
        </Link>
        <Link to="/report-found" className="btn btn-lg btn-hero-outline">
          Report Found Item
        </Link>
        <Link to="/search" className="btn btn-lg btn-hero-outline">
          Search Items
        </Link>
      </div>
    </section>
  );
}
