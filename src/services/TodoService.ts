/**
 * TodoService.ts
 * 
 * This service implements the core business logic for managing todos.
 * It acts as an intermediary between the data model and the database,
 * handling all CRUD operations and search functionality.
 */
import { Todo, createTodo, CreateTodoSchema, UpdateTodoSchema } from '../models/Todo.js';
import { z } from 'zod';
import { databaseService } from './DatabaseService.js';

/**
 * TodoService Class
 * 
 * This service follows the repository pattern to provide a clean
 * interface for working with todos. It encapsulates all database
 * operations and business logic in one place.
 */
class TodoService {
  /**
   * Create a new todo
   * 
   * This method:
   * 1. Uses the factory function to create a new Todo object
   * 2. Persists it to the database
   * 3. Returns the created Todo
   * 
   * @param data Validated input data (title and description)
   * @returns The newly created Todo
   */
  createTodo(data: z.infer<typeof CreateTodoSchema>): Todo {
    // Use the factory function to create a Todo with proper defaults
    const todo = createTodo(data);
    
    // Insert the todo into the database
    databaseService.insertTodo({
      id: todo.id,
      title: todo.title,
      description: todo.description,
      completedAt: todo.completedAt,
      createdAt: todo.createdAt,
      updatedAt: todo.updatedAt
    });
    
    // Return the created todo
    return todo;
  }

  /**
   * Get a todo by ID
   * 
   * This method:
   * 1. Queries the database for a todo with the given ID
   * 2. Converts the database record to a Todo object if found
   * 
   * @param id The UUID of the todo to retrieve
   * @returns The Todo if found, undefined otherwise
   */
  getTodo(id: string): Todo | undefined {
    const record = databaseService.getTodo(id);
    
    // Return undefined if no todo was found
    if (!record) return undefined;
    
    // Convert the database record to a Todo object
    return this.recordToTodo(record);
  }

  /**
   * Get all todos
   * 
   * This method returns all todos in the database without filtering.
   * 
   * @returns Array of all Todos
   */
  getAllTodos(): Todo[] {
    const records = databaseService.getAllTodos();
    
    // Convert each database record to a Todo object
    return records.map(record => this.recordToTodo(record));
  }

  /**
   * Get all active (non-completed) todos
   * 
   * This method returns only todos that haven't been marked as completed.
   * A todo is considered active when its completedAt field is NULL.
   * 
   * @returns Array of active Todos
   */
  getActiveTodos(): Todo[] {
    const records = databaseService.getAllTodos();
    
    // Filter only active todos and convert to Todo objects
    return records
      .filter(record => record.completedAt === null)
      .map(record => this.recordToTodo(record));
  }

  /**
   * Update a todo
   * 
   * This method:
   * 1. Checks if the todo exists
   * 2. Updates the specified fields
   * 3. Returns the updated todo
   * 
   * @param data The update data (id required, title/description optional)
   * @returns The updated Todo if found, undefined otherwise
   */
  updateTodo(data: z.infer<typeof UpdateTodoSchema>): Todo | undefined {
    // First check if the todo exists
    const todo = this.getTodo(data.id);
    if (!todo) return undefined;

    // Create a timestamp for the update
    const updatedAt = new Date().toISOString();
    
    // Update the record with new values or keep existing ones if not provided
    const updatedRecord = {
      id: todo.id,
      title: data.title || todo.title,
      description: data.description || todo.description,
      completedAt: todo.completedAt,
      createdAt: todo.createdAt,
      updatedAt: updatedAt
    };
    
    databaseService.updateTodo(updatedRecord);
    
    // Return the updated todo
    return this.getTodo(todo.id);
  }

  /**
   * Mark a todo as completed
   * 
   * This method:
   * 1. Checks if the todo exists
   * 2. Sets the completedAt timestamp to the current time
   * 3. Returns the updated todo
   * 
   * @param id The UUID of the todo to complete
   * @returns The updated Todo if found, undefined otherwise
   */
  completeTodo(id: string): Todo | undefined {
    // First check if the todo exists
    const todo = this.getTodo(id);
    if (!todo) return undefined;

    // Create a timestamp for the completion and update
    const now = new Date().toISOString();
    
    // Update the record with completed timestamp
    const updatedRecord = {
      id: todo.id,
      title: todo.title,
      description: todo.description,
      completedAt: now,
      createdAt: todo.createdAt,
      updatedAt: now
    };
    
    databaseService.updateTodo(updatedRecord);
    
    // Return the updated todo
    return this.getTodo(id);
  }

  /**
   * Delete a todo
   * 
   * This method removes a todo from the database permanently.
   * 
   * @param id The UUID of the todo to delete
   * @returns true if deleted, false if not found or not deleted
   */
  deleteTodo(id: string): boolean {
    return databaseService.deleteTodo(id);
  }

  /**
   * Search todos by title
   * 
   * This method performs a case-insensitive partial match search
   * on todo titles.
   * 
   * @param title The search term to look for in titles
   * @returns Array of matching Todos
   */
  searchByTitle(title: string): Todo[] {
    const records = databaseService.getAllTodos();
    const searchTerm = title.toLowerCase();
    
    // Filter todos that contain the search term (case-insensitive)
    return records
      .filter(record => record.title.toLowerCase().includes(searchTerm))
      .map(record => this.recordToTodo(record));
  }

  /**
   * Search todos by date
   * 
   * This method finds todos created on a specific date.
   * It matches the start of the ISO string with the given date.
   * 
   * @param dateStr The date to search for in YYYY-MM-DD format
   * @returns Array of matching Todos
   */
  searchByDate(dateStr: string): Todo[] {
    const records = databaseService.getAllTodos();
    
    // Filter todos created on the specified date
    return records
      .filter(record => record.createdAt.startsWith(dateStr))
      .map(record => this.recordToTodo(record));
  }

  /**
   * Generate a summary of active todos
   * 
   * This method creates a markdown-formatted summary of all active todos.
   * 
   * WHY RETURN FORMATTED STRING?
   * - Provides ready-to-display content for the MCP client
   * - Encapsulates formatting logic in the service
   * - Makes it easy for LLMs to present a readable summary
   * 
   * @returns Markdown-formatted summary string
   */
  summarizeActiveTodos(): string {
    const activeTodos = this.getActiveTodos();
    
    // Handle the case when there are no active todos
    if (activeTodos.length === 0) {
      return "No active todos found.";
    }
    
    // Create a bulleted list of todo titles
    const summary = activeTodos.map(todo => `- ${todo.title}`).join('\n');
    return `# Active Todos Summary\n\nThere are ${activeTodos.length} active todos:\n\n${summary}`;
  }
  
  /**
   * Helper to convert a database record to a Todo object
   * 
   * This private method handles the conversion between the database
   * representation and the application model.
   * 
   * WHY SEPARATE THIS LOGIC?
   * - Avoids repeating the conversion code in multiple methods
   * - Creates a single place to update if the model changes
   * - Isolates database-specific knowledge from the rest of the code
   * 
   * @param record The database record data
   * @returns A properly formatted Todo object
   */
  private recordToTodo(record: any): Todo {
    return {
      id: record.id,
      title: record.title,
      description: record.description,
      completedAt: record.completedAt,
      completed: record.completedAt !== null, // Computed from completedAt
      createdAt: record.createdAt,
      updatedAt: record.updatedAt
    };
  }
}

// Create a singleton instance for use throughout the application
export const todoService = new TodoService();