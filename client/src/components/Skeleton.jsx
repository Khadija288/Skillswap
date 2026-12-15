import React from 'react';

export default function Skeleton({ n = 4, cols = 'grid2' }) {
  return (
    <div className={cols}>
      {Array.from({ length: n }).map((_, i) => (
        <div className="card skel" key={i}>
          <div className="row">
            <span className="skeleton circle" />
            <div className="grow">
              <span className="skeleton line w60" />
              <span className="skeleton line w40" />
            </div>
          </div>
          <span className="skeleton line w30" />
          <span className="skeleton pill-s" />
          <span className="skeleton line w30" />
          <span className="skeleton pill-s" />
          <span className="skeleton btn-s" />
        </div>
      ))}
    </div>
  );
}
