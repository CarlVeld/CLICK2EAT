export interface User {
  uid: string
  name: string
  phone: string
  lrn?: string
  isStudent: boolean
  isAdmin: boolean
  createdAt: Date
}

export interface MenuItem {
  id: string
  name: string
  description: string
  price: number
  category: string
  image: string
  available: boolean
  preparationTime: number // in minutes
}

export interface OrderItem {
  menuItemId: string
  name: string
  price: number
  quantity: number
  image: string
}

export interface Order {
  id: string
  userId: string
  userName: string
  userPhone: string
  items: OrderItem[]
  totalAmount: number
  status: "pending" | "preparing" | "ready" | "completed" | "cancelled"
  preparationTime: number
  orderTime: Date
  completedTime?: Date
  orderNumber: number
}
