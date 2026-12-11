function RequestError({ message }) {
  return message ? <div aria-live="assertive" className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{message}</div> : null;
}

export default RequestError;
