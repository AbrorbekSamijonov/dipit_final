import { ClipLoader } from 'react-spinners';

const LoadingSpinner = () => {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black z-50">
      <ClipLoader color="#f97316" size={50} />
    </div>
  );
};

export default LoadingSpinner;
