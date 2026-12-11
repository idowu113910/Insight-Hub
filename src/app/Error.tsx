import { Link, useNavigate } from "react-router-dom";

const ErrorPage = () => {
  const navigate = useNavigate();

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f1f4f8] px-4 py-8 font-['Geist',sans-serif]">
      <section className="w-full max-w-md rounded-3xl bg-white px-6 py-10 text-center sm:max-w-lg sm:px-10 sm:py-14">
        <p className="text-5xl font-medium text-[#1890ff] sm:text-6xl">404</p>

        <h1 className="mt-4 text-xl font-medium leading-7 text-[#121212] sm:text-2xl">
          Page not found
        </h1>

        <p className="mt-2 text-sm leading-[22px] text-[#73818c]">
          Sorry, the page you're looking for doesn't exist or has been moved.
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="flex-1 cursor-pointer rounded-lg border border-[#e7f0f8] bg-white px-3 py-[5px] text-sm text-[#121212] transition-colors hover:bg-[#f8fafc]"
          >
            Go back
          </button>

          <Link
            to="/dashboard"
            className="flex-1 rounded-lg border border-[#0050b3] bg-[#1890ff] px-3 py-[5px] text-sm text-white transition-colors hover:bg-[#0050b3]"
          >
            Back to Dashboard
          </Link>
        </div>
      </section>
    </main>
  );
};

export default ErrorPage;
