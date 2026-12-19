import jwt from "jsonwebtoken";

export const cookieOptions = () => ({
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/"
});

const generateToken = (res, userId) => {
    const token = jwt.sign(
        { id: userId.toString() },
        process.env.JWT_SECRET,
        {
            expiresIn: process.env.JWT_EXPIRES_IN || "7d",
            algorithm: "HS256"
        }
    );

    res.cookie("token", token, {
        ...cookieOptions(),
        maxAge: 7 * 24 * 60 * 60 * 1000
    });
};

export default generateToken;