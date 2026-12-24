import { data } from "react-router";

/** Any other address. The error page in root.tsx does the talking. */
export const loader = () => { throw data(null, { status: 404 }); };
export default () => null;
