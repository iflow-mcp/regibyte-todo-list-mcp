/**
 * DatabaseService.ts
 * 
 * This file implements a lightweight in-memory database service for the Todo application.
 * Modified to use in-memory storage instead of SQLite to avoid compilation issues.
 */
import { config, ensureDbFolder } from '../config.js';

interface TodoRecord {
  id: string;
  title: string;
  description: string;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * DatabaseService Class
 * 
 * This service manages an in-memory database for the Todo application.
 * It follows the singleton pattern to ensure only one database instance exists.
 */
class DatabaseService {
  private todos: Map<string, TodoRecord>;
  private dbPath: string;

  constructor() {
    this.todos = new Map();
    this.dbPath = config.db.path;
    
    // Try to load existing data from file if available
    this.loadFromFile();
  }

  /**
   * Load todos from JSON file
   */
  private loadFromFile(): void {
    try {
      const fs = require('fs');
      ensureDbFolder();
      if (fs.existsSync(this.dbPath)) {
        const data = fs.readFileSync(this.dbPath, 'utf-8');
        const records = JSON.parse(data) as TodoRecord[];
        records.forEach(record => {
          this.todos.set(record.id, record);
        });
      }
    } catch (error) {
      // If file doesn't exist or can't be read, start with empty database
      console.error('Could not load from file, starting with empty database:', error);
    }
  }

  /**
   * Save todos to JSON file
   */
  private saveToFile(): void {
    try {
      const fs = require('fs');
      ensureDbFolder();
      const records = Array.from(this.todos.values());
      fs.writeFileSync(this.dbPath, JSON.stringify(records, null, 2));
    } catch (error) {
      console.error('Could not save to file:', error);
    }
  }

  /**
   * Get all todos
   */
  getAllTodos(): TodoRecord[] {
    return Array.from(this.todos.values());
  }

  /**
   * Get a todo by ID
   */
  getTodo(id: string): TodoRecord | undefined {
    return this.todos.get(id);
  }

  /**
   * Insert a new todo
   */
  insertTodo(todo: TodoRecord): void {
    this.todos.set(todo.id, todo);
    this.saveToFile();
  }

  /**
   * Update a todo
   */
  updateTodo(todo: TodoRecord): void {
    if (this.todos.has(todo.id)) {
      this.todos.set(todo.id, todo);
      this.saveToFile();
    }
  }

  /**
   * Delete a todo
   */
  deleteTodo(id: string): boolean {
    const existed = this.todos.delete(id);
    if (existed) {
      this.saveToFile();
    }
    return existed;
  }

  /**
   * Close the database connection
   * For in-memory database, this just saves to file
   */
  close(): void {
    this.saveToFile();
  }
}

// Create a singleton instance that will be used throughout the application
export const databaseService = new DatabaseService();