using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MC_BE.Core.Entities;

[Table("daily_traffic_stats")]
public class DailyTrafficStat
{
    [Key]
    [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
    [Column("Id")]
    public int Id { get; set; }

    [Required]
    [Column("Date")]
    public DateOnly Date { get; set; }

    [Column("VisitCount")]
    public int VisitCount { get; set; }

    [Column("UniqueVisitors")]
    public int UniqueVisitors { get; set; }
}
