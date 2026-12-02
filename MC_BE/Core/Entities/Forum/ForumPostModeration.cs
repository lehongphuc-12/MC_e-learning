using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MC_BE.Core.Entities;

[Table("forum_post_moderations")]
public class ForumPostModeration
{
    [Key]
    [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
    [Column("ModerationID")]
    public int ModerationId { get; set; }

    [Required]
    [Column("PostID")]
    public int PostId { get; set; }

    [Required]
    [Column("AuthorID")]
    public int AuthorId { get; set; }

    [Required]
    [Column("AdminID")]
    public int AdminId { get; set; }

    [Column("ReportID")]
    public int? ReportId { get; set; }

    [Required]
    [MaxLength(20)]
    [Column("ActionType")]
    public string ActionType { get; set; } = "HIDDEN"; // HIDDEN, DELETED, RESTORED

    [Required]
    [MaxLength(1000)]
    [Column("Reason")]
    public string Reason { get; set; } = string.Empty;

    [Required]
    [MaxLength(255)]
    [Column("PostTitle")]
    public string PostTitle { get; set; } = string.Empty;

    [Required]
    [Column("PostContentSnapshot")]
    public string PostContentSnapshot { get; set; } = string.Empty;

    [Column("PostImageUrlSnapshot")]
    public string? PostImageUrlSnapshot { get; set; }

    [Column("PostCreatedAtSnapshot")]
    public DateTime PostCreatedAtSnapshot { get; set; }

    [Column("ActionAt")]
    public DateTime ActionAt { get; set; } = DateTime.UtcNow;

    [MaxLength(2000)]
    [Column("AppealMessage")]
    public string? AppealMessage { get; set; }

    [Column("AppealedAt")]
    public DateTime? AppealedAt { get; set; }

    [MaxLength(20)]
    [Column("AppealStatus")]
    public string? AppealStatus { get; set; } // null, PENDING, APPROVED, REJECTED

    [MaxLength(1000)]
    [Column("AppealReviewNote")]
    public string? AppealReviewNote { get; set; }

    [Column("AppealReviewedAt")]
    public DateTime? AppealReviewedAt { get; set; }

    [Column("AppealReviewedByAdminID")]
    public int? AppealReviewedByAdminId { get; set; }

    // Navigation properties
    [ForeignKey("PostId")]
    public virtual ForumPost Post { get; set; } = null!;

    [ForeignKey("AuthorId")]
    public virtual User Author { get; set; } = null!;

    [ForeignKey("AdminId")]
    public virtual User Admin { get; set; } = null!;

    [ForeignKey("ReportId")]
    public virtual ForumReport? Report { get; set; }

    [ForeignKey("AppealReviewedByAdminId")]
    public virtual User? AppealReviewedByAdmin { get; set; }
}
