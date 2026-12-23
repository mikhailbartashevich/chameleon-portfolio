import { person } from "../../shared/profile.ts";
import { External } from "./External.tsx";

export const ProfileLinks = () => (
  <nav aria-label="Profiles">
    <External href={person.links.linkedin}>LinkedIn</External>
    <External href={person.links.github}>GitHub</External>
  </nav>
);
