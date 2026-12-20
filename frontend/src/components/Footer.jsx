import React from 'react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="footer">
      <p>
        &copy; {new Date().getFullYear()} Campus Lost &amp; Found &mdash; Helping students recover belongings.
      </p>
      <p className="mt-8">
        <Link to="/">Home</Link> &nbsp;·&nbsp;
        <Link to="/search">Search</Link> &nbsp;·&nbsp;
        <Link to="/report-lost">Report Lost</Link> &nbsp;·&nbsp;
        <Link to="/report-found">Report Found</Link>
      </p>
    </footer>
  );
}
