// Cliente de Supabase (se importa como módulo ES: <script type="module">)
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm";

const supabaseUrl = "https://ovyqworyhmgbqsuerjou.supabase.co";

// Clave "anon" (pública por diseño). Es segura SOLO si todas las tablas tienen RLS activado.
// NUNCA pongas aquí la clave "service_role".
const supabaseKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im92eXF3b3J5aG1nYnFzdWVyam91Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYwODI5ODEsImV4cCI6MjExMTY1ODk4MX0.F_-h19WjnxHj2nvhJSm4qAqHNl56nS61651vjquoS1E";

export const supabase = createClient(supabaseUrl, supabaseKey);
