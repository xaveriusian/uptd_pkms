import bcrypt from "bcryptjs";
import pool from "../db.js";

export const rehabLogin = async (req, res) => {
  const { email, password } = req.body;

  try {
    const result = await pool.query(
      "SELECT id, nama, email, password FROM rehab WHERE email = $1",
      [email]
    );

    const petugas = result.rows[0];
    const passwordMatches =
      petugas && (await bcrypt.compare(password ?? "", petugas.password));

    if (!passwordMatches) {
      return res.status(401).json({ ok: false, message: "Email atau kata sandi salah." });
    }

    await pool.query("SELECT refresh_klien_usia()");

    res.json({
      ok: true,
      user: { id: petugas.id, nama: petugas.nama, email: petugas.email },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ ok: false, message: "Basis data tidak merespons." });
  }
}

