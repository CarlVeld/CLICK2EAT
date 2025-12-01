"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { LogOut, Plus, Edit2, Trash2, Clock, Package, CheckCircle, DollarSign, AlertCircle, Search } from "lucide-react"
import { auth, db } from "@/lib/firebase"
import { signOut } from "firebase/auth"
import {
  collection,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp,
  query,
  orderBy,
} from "firebase/firestore"
import type { MenuItem, Order, User } from "@/types"
import { format } from "date-fns"

interface AdminDashboardProps {
  user: User
}

export default function AdminDashboard({ user }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<"orders" | "menu">("orders")
  const [orders, setOrders] = useState<Order[]>([])
  const [menuItems, setMenuItems] = useState<MenuItem[]>([])
  const [showAddItem, setShowAddItem] = useState(false)
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: "",
    category: "Meals",
    image: "",
    preparationTime: "",
  })

  useEffect(() => {
    // Listen to orders
    const q = query(collection(db, "orders"), orderBy("orderTime", "desc"))
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const ordersList: Order[] = []
      snapshot.forEach((doc) => {
        const data = doc.data()
        ordersList.push({
          id: doc.id,
          ...data,
          orderTime: data.orderTime?.toDate(),
          completedTime: data.completedTime?.toDate(),
        } as Order)
      })
      setOrders(ordersList)
    })

    return () => unsubscribe()
  }, [])

  useEffect(() => {
    // Listen to menu items
    const unsubscribe = onSnapshot(collection(db, "menuItems"), (snapshot) => {
      const items: MenuItem[] = []
      snapshot.forEach((doc) => {
        items.push({ id: doc.id, ...doc.data() } as MenuItem)
      })
      setMenuItems(items)
    })

    return () => unsubscribe()
  }, [])

  const updateOrderStatus = async (orderId: string, status: Order["status"]) => {
    await updateDoc(doc(db, "orders", orderId), {
      status,
      ...(status === "completed" && { completedTime: serverTimestamp() }),
    })
  }

  const toggleItemAvailability = async (itemId: string, currentStatus: boolean) => {
    await updateDoc(doc(db, "menuItems", itemId), {
      available: !currentStatus,
    })
  }

  const handleAddOrEditItem = async (e: React.FormEvent) => {
    e.preventDefault()

    const itemData = {
      name: formData.name,
      description: formData.description,
      price: Number.parseFloat(formData.price),
      category: formData.category,
      image: formData.image || "/placeholder.svg?height=300&width=400",
      preparationTime: Number.parseInt(formData.preparationTime),
      available: true,
    }

    try {
      if (editingItem) {
        await updateDoc(doc(db, "menuItems", editingItem.id), itemData)
        setEditingItem(null)
      } else {
        await addDoc(collection(db, "menuItems"), itemData)
      }

      setFormData({
        name: "",
        description: "",
        price: "",
        category: "Meals",
        image: "",
        preparationTime: "",
      })
      setShowAddItem(false)
    } catch (error) {
      console.error("Error saving item:", error)
      alert("Failed to save item")
    }
  }

  const handleEditItem = (item: MenuItem) => {
    setEditingItem(item)
    setFormData({
      name: item.name,
      description: item.description,
      price: item.price.toString(),
      category: item.category,
      image: item.image,
      preparationTime: item.preparationTime.toString(),
    })
    setShowAddItem(true)
  }

  const handleDeleteItem = async (itemId: string) => {
    if (confirm("Are you sure you want to delete this item?")) {
      await deleteDoc(doc(db, "menuItems", itemId))
    }
  }

  const pendingOrders = orders.filter((o) => o.status === "pending")
  const preparingOrders = orders.filter((o) => o.status === "preparing")
  const readyOrders = orders.filter((o) => o.status === "ready")

  const completedToday = orders.filter((o) => {
    if (!o.orderTime) return false
    const today = new Date()
    const orderDate = o.orderTime
    return (
      o.status === "completed" &&
      orderDate.getDate() === today.getDate() &&
      orderDate.getMonth() === today.getMonth() &&
      orderDate.getFullYear() === today.getFullYear()
    )
  })

  const todayRevenue = completedToday.reduce((sum, order) => sum + order.totalAmount, 0)
  const activeOrders = [...pendingOrders, ...preparingOrders, ...readyOrders]

  const filteredMenuItems = menuItems.filter(
    (item) =>
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.category.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  return (
    <div className="min-h-screen bg-white">
      {/* Header - FoodPanda style */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <img src="/logo.png" alt="COOP MENU" className="w-12 h-12 object-contain" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">COOP MENU</h1>
                <p className="text-sm text-gray-500">Admin Dashboard</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="hidden md:flex items-center gap-2 px-4 py-2 bg-green-50 rounded-lg">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                <span className="text-sm font-medium text-gray-700">{user.name}</span>
              </div>
              <button
                onClick={() => signOut(auth)}
                className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <LogOut size={20} />
                <span className="hidden md:inline">Logout</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Stats Cards - FoodPanda style */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-br from-green-500 to-emerald-600 rounded-2xl p-6 text-white shadow-lg"
          >
            <div className="flex items-center justify-between mb-2">
              <Package size={24} />
              <span className="text-3xl font-bold">{activeOrders.length}</span>
            </div>
            <p className="text-green-100 text-sm font-medium">Active Orders</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white rounded-2xl p-6 border-2 border-blue-100 shadow-sm"
          >
            <div className="flex items-center justify-between mb-2">
              <Clock size={24} className="text-blue-600" />
              <span className="text-3xl font-bold text-gray-900">{preparingOrders.length}</span>
            </div>
            <p className="text-gray-600 text-sm font-medium">Preparing</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white rounded-2xl p-6 border-2 border-green-100 shadow-sm"
          >
            <div className="flex items-center justify-between mb-2">
              <CheckCircle size={24} className="text-green-600" />
              <span className="text-3xl font-bold text-gray-900">{completedToday.length}</span>
            </div>
            <p className="text-gray-600 text-sm font-medium">Completed Today</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white rounded-2xl p-6 border-2 border-purple-100 shadow-sm"
          >
            <div className="flex items-center justify-between mb-2">
              <DollarSign size={24} className="text-purple-600" />
              <span className="text-3xl font-bold text-gray-900">₱{todayRevenue}</span>
            </div>
            <p className="text-gray-600 text-sm font-medium">Today's Revenue</p>
          </motion.div>
        </div>

        {/* Tabs - FoodPanda style */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 mb-6 p-2">
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab("orders")}
              className={`flex-1 px-6 py-3 rounded-xl font-semibold transition-all ${
                activeTab === "orders" ? "bg-green-500 text-white shadow-md" : "text-gray-600 hover:bg-gray-50"
              }`}
            >
              Orders
            </button>
            <button
              onClick={() => setActiveTab("menu")}
              className={`flex-1 px-6 py-3 rounded-xl font-semibold transition-all ${
                activeTab === "menu" ? "bg-green-500 text-white shadow-md" : "text-gray-600 hover:bg-gray-50"
              }`}
            >
              Menu Management
            </button>
          </div>
        </div>

        {/* Orders Tab */}
        {activeTab === "orders" && (
          <div className="space-y-6">
            {/* Pending Orders */}
            {pendingOrders.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <AlertCircle className="text-amber-500" size={24} />
                  <h2 className="text-xl font-bold text-gray-900">New Orders ({pendingOrders.length})</h2>
                </div>
                <div className="grid gap-4">
                  {pendingOrders.map((order) => (
                    <OrderCard key={order.id} order={order} updateOrderStatus={updateOrderStatus} type="pending" />
                  ))}
                </div>
              </div>
            )}

            {/* Preparing Orders */}
            {preparingOrders.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <Clock className="text-blue-500" size={24} />
                  <h2 className="text-xl font-bold text-gray-900">Preparing ({preparingOrders.length})</h2>
                </div>
                <div className="grid gap-4">
                  {preparingOrders.map((order) => (
                    <OrderCard key={order.id} order={order} updateOrderStatus={updateOrderStatus} type="preparing" />
                  ))}
                </div>
              </div>
            )}

            {/* Ready Orders */}
            {readyOrders.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <CheckCircle className="text-green-500" size={24} />
                  <h2 className="text-xl font-bold text-gray-900">Ready for Pickup ({readyOrders.length})</h2>
                </div>
                <div className="grid gap-4">
                  {readyOrders.map((order) => (
                    <OrderCard key={order.id} order={order} updateOrderStatus={updateOrderStatus} type="ready" />
                  ))}
                </div>
              </div>
            )}

            {activeOrders.length === 0 && (
              <div className="bg-white rounded-2xl border-2 border-dashed border-gray-300 p-12 text-center">
                <Package size={64} className="mx-auto text-gray-400 mb-4" />
                <p className="text-gray-600 text-lg font-medium">No active orders</p>
                <p className="text-gray-400 text-sm mt-2">New orders will appear here</p>
              </div>
            )}
          </div>
        )}

        {/* Menu Tab */}
        {activeTab === "menu" && (
          <div>
            <div className="flex flex-col md:flex-row gap-4 justify-between items-start md:items-center mb-6">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="text"
                  placeholder="Search menu items..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
              </div>

              <button
                onClick={() => {
                  setShowAddItem(true)
                  setEditingItem(null)
                  setFormData({
                    name: "",
                    description: "",
                    price: "",
                    category: "Meals",
                    image: "",
                    preparationTime: "",
                  })
                }}
                className="flex items-center gap-2 px-6 py-3 bg-green-500 hover:bg-green-600 text-white font-semibold rounded-xl transition-colors shadow-md"
              >
                <Plus size={20} />
                Add New Item
              </button>
            </div>

            {/* Add/Edit Form */}
            {showAddItem && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="bg-white rounded-2xl border border-gray-200 p-6 mb-6 shadow-sm"
              >
                <h3 className="text-xl font-bold text-gray-900 mb-6">
                  {editingItem ? "Edit Menu Item" : "Add New Menu Item"}
                </h3>
                <form onSubmit={handleAddOrEditItem} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Item Name</label>
                    <input
                      type="text"
                      placeholder="e.g. Chicken Adobo"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Price (₱)</label>
                    <input
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={formData.price}
                      onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                      required
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
                    <select
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    >
                      <option>Meals</option>
                      <option>Snacks</option>
                      <option>Drinks</option>
                      <option>Desserts</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Preparation Time (mins)</label>
                    <input
                      type="number"
                      placeholder="15"
                      value={formData.preparationTime}
                      onChange={(e) => setFormData({ ...formData, preparationTime: e.target.value })}
                      required
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">Image URL</label>
                    <input
                      type="text"
                      placeholder="https://example.com/image.jpg"
                      value={formData.image}
                      onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                    <textarea
                      placeholder="Describe your delicious dish..."
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      required
                      rows={3}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent resize-none"
                    />
                  </div>

                  <div className="flex gap-3 md:col-span-2">
                    <button
                      type="submit"
                      className="flex-1 py-3 bg-green-500 hover:bg-green-600 text-white font-semibold rounded-xl transition-colors"
                    >
                      {editingItem ? "Update Item" : "Add Item"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddItem(false)
                        setEditingItem(null)
                      }}
                      className="px-8 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-xl transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </motion.div>
            )}

            {/* Menu Items Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredMenuItems.map((item) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-white rounded-2xl border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow"
                >
                  <div className="relative h-48 bg-gray-100">
                    <img
                      src={item.image || "/placeholder.svg"}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                    {/* Added price badge */}
                    <div className="absolute top-3 right-3 bg-green-500 text-white px-3 py-1 rounded-full text-sm font-bold">
                      ₱{item.price}
                    </div>
                    {/* Moved toggle button to be more prominent */}
                    <button
                      onClick={() => toggleItemAvailability(item.id, item.available)}
                      className={`absolute top-3 left-3 px-3 py-1 rounded-full text-xs font-bold ${
                        item.available ? "bg-green-500 text-white" : "bg-gray-800 text-white"
                      }`}
                    >
                      {item.available ? "Available" : "Unavailable"}
                    </button>
                  </div>

                  <div className="p-4">
                    <h3 className="text-lg font-bold text-gray-900 mb-1">{item.name}</h3>
                    <p className="text-sm text-gray-600 mb-2">{item.description}</p>
                    <div className="flex items-center gap-2 text-sm text-gray-500 mb-4">
                      <Clock size={14} />
                      <span>{item.preparationTime} mins</span>
                      <span className="mx-2">•</span>
                      <span>{item.category}</span>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => handleEditItem(item)}
                        className="flex-1 flex items-center justify-center gap-2 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors font-medium"
                      >
                        <Edit2 size={16} />
                        Edit
                      </button>
                      <button
                        onClick={() => handleDeleteItem(item.id)}
                        className="flex-1 flex items-center justify-center gap-2 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors font-medium"
                      >
                        <Trash2 size={16} />
                        Delete
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function OrderCard({
  order,
  updateOrderStatus,
  type,
}: {
  order: Order
  updateOrderStatus: (id: string, status: Order["status"]) => void
  type: "pending" | "preparing" | "ready"
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow"
    >
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-xl font-bold text-gray-900">Order #{order.orderNumber}</h3>
          <p className="text-sm text-gray-600 mt-1">
            {order.userName} • {order.userPhone}
          </p>
          {order.orderTime && <p className="text-sm text-gray-500 mt-1">{format(order.orderTime, "MMM dd, h:mm a")}</p>}
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold text-green-600">₱{order.totalAmount}</p>
          <div className="flex items-center gap-1 text-sm text-gray-600 mt-1">
            <Clock size={14} />
            <span>{order.preparationTime} mins</span>
          </div>
        </div>
      </div>

      <div className="space-y-2 mb-4">
        {order.items.map((item, idx) => (
          <div key={idx} className="flex justify-between text-sm bg-gray-50 p-3 rounded-lg">
            <span className="text-gray-900 font-medium">
              {item.name} <span className="text-gray-500">x{item.quantity}</span>
            </span>
            <span className="text-gray-700">₱{item.price * item.quantity}</span>
          </div>
        ))}
      </div>

      <div className="flex gap-2">
        {type === "pending" && (
          <>
            <button
              onClick={() => updateOrderStatus(order.id, "preparing")}
              className="flex-1 py-3 bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded-xl transition-colors"
            >
              Start Preparing
            </button>
            <button
              onClick={() => updateOrderStatus(order.id, "cancelled")}
              className="px-6 py-3 bg-red-50 hover:bg-red-100 text-red-600 font-semibold rounded-xl transition-colors"
            >
              Cancel
            </button>
          </>
        )}
        {type === "preparing" && (
          <button
            onClick={() => updateOrderStatus(order.id, "ready")}
            className="flex-1 py-3 bg-green-500 hover:bg-green-600 text-white font-semibold rounded-xl transition-colors"
          >
            Mark as Ready
          </button>
        )}
        {type === "ready" && (
          <button
            onClick={() => updateOrderStatus(order.id, "completed")}
            className="flex-1 py-3 bg-gray-800 hover:bg-gray-900 text-white font-semibold rounded-xl transition-colors"
          >
            Mark as Completed
          </button>
        )}
      </div>
    </motion.div>
  )
}
