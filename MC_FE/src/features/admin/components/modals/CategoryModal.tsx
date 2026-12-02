import React, { useEffect, useState } from 'react';
import { FileText, LayoutGrid, Tag, X } from 'lucide-react';
import { AdminCategory } from '../../types/adminTypes';

interface CategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  category: AdminCategory | null;
  onSave: (categoryData: Partial<AdminCategory>) => void;
}

const fieldClass =
  'w-full bg-[var(--admin-bg-canvas)] border border-[var(--admin-border-strong)] rounded-xl px-4 py-2.5 text-sm text-[var(--admin-text-primary)] placeholder:text-[var(--admin-text-muted)] focus:outline-hidden focus:border-purple-500 transition-colors';

export const CategoryModal: React.FC<CategoryModalProps> = ({
  isOpen,
  onClose,
  category,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [iconName, setIconName] = useState('Mic');
  const [status, setStatus] = useState<'active' | 'inactive'>('active');

  useEffect(() => {
    if (category) {
      setName(category.name);
      setDescription(category.description);
      setIconName(category.iconName || 'Mic');
      setStatus(category.status || 'active');
    } else {
      setName('');
      setDescription('');
      setIconName('Mic');
      setStatus('active');
    }
  }, [category, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    onSave({
      id: category?.id,
      name: name.trim(),
      slug: name.trim().toLowerCase().replace(/\s+/g, '-'),
      description: description.trim(),
      iconName,
      status,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="category-modal-title"
        className="bg-[var(--admin-bg-surface)] border border-[var(--admin-border)] rounded-2xl w-full max-w-md shadow-2xl overflow-hidden text-[var(--admin-text-primary)]"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--admin-border)]">
          <div className="flex items-center gap-3">
            <div
              style={{
                backgroundColor: 'var(--admin-accent-purple-bg)',
                color: 'var(--admin-accent-purple)',
              }}
              className="p-2 rounded-lg"
            >
              <LayoutGrid className="w-5 h-5" />
            </div>
            <h3 id="category-modal-title" className="font-semibold text-lg text-[var(--admin-text-primary)]">
              {category ? 'Sửa danh mục' : 'Thêm danh mục mới'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="p-1.5 rounded-lg text-[var(--admin-text-secondary)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-bg-hover)] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label
              htmlFor="category-modal-name"
              className="block text-xs font-semibold text-[var(--admin-text-secondary)] uppercase tracking-wider mb-1.5"
            >
              Tên danh mục
            </label>
            <div className="relative">
              <Tag className="w-4 h-4 absolute left-3 top-3 text-[var(--admin-text-muted)]" />
              <input
                id="category-modal-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ví dụ: Dẫn chương trình sự kiện & Gala"
                className={`${fieldClass} pl-9`}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="category-modal-icon"
              className="block text-xs font-semibold text-[var(--admin-text-secondary)] uppercase tracking-wider mb-1.5"
            >
              Biểu tượng
            </label>
            <select
              id="category-modal-icon"
              value={iconName}
              onChange={(e) => setIconName(e.target.value)}
              className={`${fieldClass} cursor-pointer`}
            >
              <option value="Mic">Mic (Dẫn MC / Sự kiện)</option>
              <option value="Volume2">Volume (Luyện giọng & Phát âm)</option>
              <option value="Sparkles">Sparkles (Thần thái sân khấu)</option>
              <option value="FileText">FileText (Biên tập kịch bản)</option>
              <option value="Zap">Zap (Ứng biến sân khấu)</option>
              <option value="Award">Award (MC Chuyên nghiệp)</option>
              <option value="Users">Users (Giao tiếp khán giả)</option>
              <option value="Heart">Heart (MC Tiệc cưới & Gia đình)</option>
              <option value="Radio">Radio (Truyền hình & Phát thanh)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="category-modal-status"
              className="block text-xs font-semibold text-[var(--admin-text-secondary)] uppercase tracking-wider mb-1.5"
            >
              Trạng thái
            </label>
            <select
              id="category-modal-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as 'active' | 'inactive')}
              className={`${fieldClass} cursor-pointer`}
            >
              <option value="active">Hoạt động</option>
              <option value="inactive">Ngưng hoạt động</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="category-modal-desc"
              className="block text-xs font-semibold text-[var(--admin-text-secondary)] uppercase tracking-wider mb-1.5"
            >
              Mô tả danh mục
            </label>
            <div className="relative">
              <FileText className="w-4 h-4 absolute left-3 top-3 text-[var(--admin-text-muted)]" />
              <textarea
                id="category-modal-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Tóm tắt ngắn gọn chủ đề của danh mục này..."
                className={`${fieldClass} pl-9`}
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[var(--admin-border)]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[var(--admin-text-primary)] bg-[var(--admin-bg-control)] hover:bg-[var(--admin-bg-control-hover)] border border-[var(--admin-border)] rounded-xl transition-colors cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-white bg-purple-600 hover:bg-purple-500 rounded-xl transition-colors cursor-pointer"
            >
              {category ? 'Cập nhật' : 'Tạo danh mục'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
