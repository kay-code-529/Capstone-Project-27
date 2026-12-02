import Skeleton from './Skeleton.jsx';

export default function PageLoading() {
  return (
    <div className="container section">
      <Skeleton lines={6} label="Loading page" />
    </div>
  );
}
