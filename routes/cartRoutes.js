const express = require("express");
const router = express.Router();

const Cart = require("../models/Cart");
const Product = require("../modelss/Product");

// POST - Add product to cart
router.post("/", async (req, res) => {
    try {
        const { userId, productId, quantity } = req.body;

        if (!userId || !productId || !quantity || quantity < 1) {
            return res.status(400).json({
                message: "Enter valid userId, productId and quantity"
            });
        }

        const product = await Product.findById(productId);

        if (!product) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        if (product.stock < quantity) {
            return res.status(400).json({
                message: "Insufficient stock"
            });
        }

        let cart = await Cart.findOne({ userId });

        if (!cart) {
            cart = new Cart({ userId, items: [] });
        }

        const item = cart.items.find(
            i => i.productId.toString() === productId
        );

        if (item) {
            item.quantity += quantity;
        } else {
            cart.items.push({ productId, quantity });
        }

        cart.totalAmount = 0;

        for (const i of cart.items) {
            const p = await Product.findById(i.productId);
            if (p) {
                cart.totalAmount += p.price * i.quantity;
            }
        }

        await cart.save();

        res.status(201).json(cart);

    } catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
});

// GET - View cart
router.get("/:userId", async (req, res) => {
    try {
        const cart = await Cart.findOne({
            userId: req.params.userId
        }).populate("items.productId");

        if (!cart) {
            return res.status(404).json({
                message: "Cart not found"
            });
        }

        res.status(200).json(cart);

    } catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
});

// DELETE - Remove cart
router.delete("/:userId", async (req, res) => {
    try {
        const cart = await Cart.findOneAndDelete({
            userId: req.params.userId
        });

        if (!cart) {
            return res.status(404).json({
                message: "Cart not found"
            });
        }

        res.status(200).json({
            message: "Cart deleted successfully"
        });

    } catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
});

module.exports = router;